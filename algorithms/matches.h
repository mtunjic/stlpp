#pragma once

#include <array>
#include <cstddef>
#include <string_view>
#include <vector>

namespace mt {

/// Knuth–Morris–Pratt: every starting offset where `pattern` occurs in `text`.
/// Empty pattern yields an empty result. Overlapping matches are reported
/// (e.g. "aaa" in "aaaa" -> {0, 1}).
///
/// Flow: build the prefix table `pi` in O(m); scan the text in O(n). On a
/// mismatch jump `j = pi[j-1]` instead of restarting. On a full match record
/// `i+1-m` and continue with `j = pi[m-1]`.
///
/// Example:
///   mt::matches("ababcababa", "aba");  // {0, 5, 7}
[[nodiscard]] constexpr std::vector<std::size_t> matches(std::string_view text,
                                                         std::string_view pattern)
{
    if (pattern.empty() || pattern.size() > text.size()) {
        return {};
    }

    std::vector<std::size_t> hits;
    if (pattern.size() == 1) {
        const char ch = pattern[0];
        std::size_t pos = 0;
        while ((pos = text.find(ch, pos)) != std::string_view::npos) {
            hits.push_back(pos);
            ++pos;
        }
        return hits;
    }

    auto run_kmp = [&](std::size_t* pi) {
        const std::size_t m = pattern.size();
        pi[0] = 0;
        for (std::size_t i = 1, j = 0; i < m; ++i) {
            while (j > 0 && pattern[i] != pattern[j]) {
                j = pi[j - 1];
            }
            if (pattern[i] == pattern[j]) {
                ++j;
            }
            pi[i] = j;
        }

        for (std::size_t i = 0, j = 0; i < text.size(); ++i) {
            while (j > 0 && text[i] != pattern[j]) {
                j = pi[j - 1];
            }
            if (text[i] == pattern[j]) {
                ++j;
            }
            if (j == m) {
                hits.push_back(i + 1 - j);
                j = pi[j - 1];
            }
        }
    };

    constexpr std::size_t k_stack_pi = 64;
    if (pattern.size() <= k_stack_pi) {
        std::array<std::size_t, k_stack_pi> stack_pi{};
        run_kmp(stack_pi.data());
    } else {
        std::vector<std::size_t> heap_pi(pattern.size(), 0);
        run_kmp(heap_pi.data());
    }
    return hits;
}

}  // namespace mt

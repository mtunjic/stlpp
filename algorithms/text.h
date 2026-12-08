#pragma once

#include "split.h"

#include <cstddef>
#include <string>
#include <string_view>
#include <vector>

namespace mt {

namespace detail {

[[nodiscard]] constexpr bool is_ascii_space(char c) noexcept
{
    return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\v' || c == '\f';
}

}  // namespace detail

/// Split on `\\n` (keeps empty lines so `unlines(lines(s))` round-trips
/// when the input does not end with a newline).
///
/// Example:
///   mt::lines("a\\nb\\n");  // {"a", "b", ""}
[[nodiscard]] constexpr std::vector<std::string> lines(std::string_view text)
{
    return split_copy(text, "\n");
}

/// Join lines with `\\n`.
///
/// Example:
///   mt::unlines(std::vector<std::string>{"a", "b"});  // "a\\nb"
[[nodiscard]] constexpr std::string unlines(const std::vector<std::string>& rows)
{
    return join(rows, "\n");
}

/// Split on ASCII whitespace; consecutive whitespace collapses (no empty tokens).
///
/// Example:
///   mt::words("  one  two three ");  // {"one", "two", "three"}
[[nodiscard]] constexpr std::vector<std::string> words(std::string_view text)
{
    std::vector<std::string> out;
    const std::size_t n = text.size();
    std::size_t i = 0;
    while (i < n) {
        while (i < n && detail::is_ascii_space(text[i])) {
            ++i;
        }
        if (i == n) {
            break;
        }
        const std::size_t start = i;
        while (i < n && !detail::is_ascii_space(text[i])) {
            ++i;
        }
        out.emplace_back(text.substr(start, i - start));
    }
    return out;
}

/// Join words with a single space.
///
/// Example:
///   mt::unwords(std::vector<std::string>{"one", "two"});  // "one two"
[[nodiscard]] constexpr std::string unwords(const std::vector<std::string>& tokens)
{
    return join(tokens, " ");
}

}  // namespace mt

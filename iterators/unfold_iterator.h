#pragma once

#include <concepts>
#include <functional>
#include <iterator>
#include <optional>
#include <utility>

namespace mt {

/// Input iterator over an `unfold` sequence. Default-constructed is the end.
///
/// Example:
///   auto f = [](int n) -> std::optional<std::pair<int, int>> {
///       if (n <= 0) return std::nullopt;
///       return std::pair{n, n - 1};
///   };
///   mt::unfold_iterator it{f, 3};
///   // *it == 3
template <typename F, typename State>
class unfold_iterator {
public:
    using Step = std::invoke_result_t<F&, const State&>;
    using Pair = typename Step::value_type;
    using iterator_concept = std::input_iterator_tag;
    using iterator_category = std::input_iterator_tag;
    using value_type = typename Pair::first_type;
    using difference_type = std::ptrdiff_t;
    using reference = value_type;
    using pointer = void;

    constexpr unfold_iterator() = default;
    constexpr unfold_iterator(F f, State state)
        : step_(std::invoke(f, state)),
          f_(std::move(f))
    {}

    [[nodiscard]] constexpr reference operator*() const { return step_.value().first; }

    constexpr unfold_iterator& operator++()
    {
        if (step_) {
            step_ = std::invoke(f_, step_->second);
        }
        return *this;
    }

    constexpr unfold_iterator operator++(int)
    {
        unfold_iterator tmp = *this;
        ++*this;
        return tmp;
    }

    friend constexpr bool operator==(const unfold_iterator& a, const unfold_iterator& b)
    {
        if (!a.step_) {
            return !b.step_;
        }
        if (!b.step_) {
            return false;
        }
#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC diagnostic push
#pragma GCC diagnostic ignored "-Wmaybe-uninitialized"
#endif
        if constexpr (std::equality_comparable<Pair>) {
            return *a.step_ == *b.step_;
        } else {
            return a.step_->second == b.step_->second;
        }
#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC diagnostic pop
#endif
    }

private:
    Step step_{std::nullopt};
    [[no_unique_address]] F f_{};
};

}  // namespace mt

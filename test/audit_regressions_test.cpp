#include "stlpp.h"

#include <array>
#include <cmath>
#include <cstdint>
#include <forward_list>
#include <limits>
#include <memory>
#include <numeric>
#include <ranges>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

#include <gtest/gtest.h>

namespace {

TEST(AuditRegression, ExclusiveScanSupportsInPlaceOutput)
{
    std::vector<int> values{1, 2, 3, 4};
    EXPECT_EQ(mt::exclusive_scan(values.begin(), values.end(), values.begin(), 0, std::plus<>{}),
              values.end());
    EXPECT_EQ(values, (std::vector<int>{0, 1, 3, 6}));
}

TEST(AuditRegression, BalancedReductionPreservesNoncommutativeOrder)
{
    std::vector<std::string> values;
    std::string expected;
    for (int i = 0; i < 40; ++i) {
        values.push_back(std::to_string(i));
        expected += values.back();
        EXPECT_EQ(mt::reduce_balanced(values, std::plus<>{}, std::string{}), expected);
    }
}

TEST(AuditRegression, ProxyAccumulatorsDoNotMutateInput)
{
    std::vector<bool> values{true, false, true};
    const auto original = values;
    EXPECT_EQ(mt::scan(values, std::logical_and<>{}), (std::vector<bool>{true, false, false}));
    EXPECT_FALSE(mt::reduce_nonempty(values, std::logical_and<>{}));
    EXPECT_EQ(values, original);
}

TEST(AuditRegression, BufferedPartitionReturnsBoundary)
{
    for (const std::vector<int>& input : {std::vector<int>{}, {1, 3}, {2, 4}, {1, 2, 3, 4}}) {
        auto actual = input;
        auto expected = input;
        std::vector<int> buffer(input.size());
        auto even = [](int x) { return x % 2 == 0; };
        auto boundary = std::stable_partition(expected.begin(), expected.end(), even);
        auto result =
            mt::partition_stable_with_buffer(actual.begin(), actual.end(), buffer.begin(), even);
        EXPECT_EQ(actual, expected);
        EXPECT_EQ(result - actual.begin(), boundary - expected.begin());
    }
}

TEST(AuditRegression, BackwardMergePreservesEquivalentElementOrder)
{
    using Item = std::pair<int, int>;
    std::vector<Item> left{{1, 0}, {2, 1}}, right{{1, 2}, {2, 3}}, actual(4), expected(4);
    auto comp = [](const Item& a, const Item& b) { return a.first < b.first; };
    std::merge(left.begin(), left.end(), right.begin(), right.end(), expected.begin(), comp);
    EXPECT_EQ(mt::merge_copy_backward(left.begin(), left.end(), right.begin(), right.end(),
                                      actual.end(), comp),
              actual.begin());
    EXPECT_EQ(actual, expected);
}

TEST(AuditRegression, CountedBoundsDoNotNarrowRangeLength)
{
    std::vector<int> values(300);
    EXPECT_EQ(mt::bounded_count(values.begin(), values.end(), std::uint8_t{100}), 100);
    EXPECT_EQ(mt::bounded_count(values.begin(), values.end(), std::int8_t{100}), 100);
}

TEST(AuditRegression, LargeStridesDoNotOverflow)
{
    std::array values{1, 2, 3};
    auto range = mt::step(values, std::numeric_limits<std::ptrdiff_t>::max());
    EXPECT_EQ(range.end() - range.begin(), 1);
    EXPECT_EQ(*range.begin(), 1);
    EXPECT_EQ(range.end().base(), values.end());
    auto huge = mt::step(
        mt::numeric_iterator<std::ptrdiff_t>{0},
        mt::numeric_iterator<std::ptrdiff_t>{std::numeric_limits<std::ptrdiff_t>::max()}, 2);
    EXPECT_EQ(huge.end().base(),
              mt::numeric_iterator<std::ptrdiff_t>{std::numeric_limits<std::ptrdiff_t>::max()});
}

TEST(AuditRegression, TreeCopiesOwnTheirLinksAndMovesEmptyTheSource)
{
    mt::btree<int> original;
    auto root = original.set_root(1);
    original.add_left(root, 2);
    original.add_right(root, 3);
    mt::btree<int> copy = original;
    mt::sink(copy.root()) = 10;
    mt::sink(mt::left_successor(copy.root())) = 20;
    EXPECT_EQ(mt::source(original.root()), 1);
    EXPECT_EQ(mt::source(mt::left_successor(original.root())), 2);
    EXPECT_EQ(mt::predecessor(mt::left_successor(copy.root())), copy.root());
    mt::btree<int> assigned;
    assigned = copy;
    copy = mt::btree<int>{};
    EXPECT_EQ(mt::source(mt::right_successor(assigned.root())), 3);
    auto moved = std::move(assigned);
    EXPECT_EQ(moved.size(), 3u);
    EXPECT_EQ(assigned.size(), 0u);
    EXPECT_TRUE(mt::empty(assigned.root()));
    assigned.set_root(9);
    EXPECT_EQ(mt::source(moved.root()), 10);
}

TEST(AuditRegression, HashTableGrowsWithMoveOnlyValues)
{
    mt::htable<int, std::unique_ptr<int>> table;
    for (int i = 0; i < 100; ++i) {
        ASSERT_TRUE(table.insert(i, std::make_unique<int>(i)));
    }
    for (int i = 0; i < 100; ++i) {
        ASSERT_NE(table.find(i), nullptr);
        EXPECT_EQ(**table.find(i), i);
    }
    auto moved = std::move(table);
    EXPECT_TRUE(table.empty());
    EXPECT_TRUE(table.insert(5, std::make_unique<int>(42)));
    EXPECT_EQ(table.size(), 1u);
    EXPECT_EQ(moved.size(), 100u);
}

struct ThrowingCopy {
    static inline bool fail = false;
    int value;
    explicit ThrowingCopy(int v) : value(v) {}
    ThrowingCopy(const ThrowingCopy& other) : value(other.value)
    {
        if (fail)
            throw std::runtime_error("copy");
    }
    ThrowingCopy(ThrowingCopy&& other) : value(other.value) {}
    ThrowingCopy& operator=(const ThrowingCopy&) = default;
    ThrowingCopy& operator=(ThrowingCopy&&) = default;
};

TEST(AuditRegression, HashTableSurvivesFailedRehash)
{
    mt::htable<int, ThrowingCopy> table;
    for (int i = 0; i < 6; ++i)
        table.insert(i, ThrowingCopy{i});
    ThrowingCopy::fail = true;
    EXPECT_THROW(table.insert(6, ThrowingCopy{6}), std::runtime_error);
    ThrowingCopy::fail = false;
    EXPECT_EQ(table.size(), 6u);
    for (int i = 0; i < 6; ++i) {
        ASSERT_NE(table.find(i), nullptr);
        EXPECT_EQ(table.find(i)->value, i);
    }
    EXPECT_TRUE(table.insert(6, ThrowingCopy{6}));
}

TEST(AuditRegression, MovedRingBufferIsSafelyEmpty)
{
    mt::ring_buffer<int> source(3);
    source.try_push(1);
    source.try_push(2);
    (void)source.try_pop();
    auto destination = std::move(source);
    EXPECT_TRUE(source.empty());
    EXPECT_FALSE(source.try_pop());
    EXPECT_THROW((void)source[0], std::out_of_range);
    EXPECT_EQ(destination.try_pop(), 2);
}

TEST(AuditRegression, QuadtreeTerminatesAtFloatingPointResolution)
{
    const double next = std::nextafter(1.0, 2.0);
    mt::quadtree tree({1, 1, next, next});
    for (int i = 0; i < 20; ++i)
        EXPECT_TRUE(tree.insert({1, 1}));
    EXPECT_EQ(tree.query({1, 1, next, next}).size(), 20u);
    mt::quadtree large({1e308, 1e308, 1.7e308, 1.7e308});
    for (int i = 0; i < 20; ++i)
        EXPECT_TRUE(large.insert({1.2e308, 1.2e308}));
    EXPECT_EQ(large.query({1e308, 1e308, 1.7e308, 1.7e308}).size(), 20u);
}

TEST(AuditRegression, FlattenSupportsConstAndTemporaryInnerRanges)
{
    const std::vector<std::vector<int>> input{{1, 2}, {}, {3}};
    auto const_range = mt::flattened(input);
    std::vector<int> collected;
    for (int x : const_range)
        collected.push_back(x);
    EXPECT_EQ(collected, (std::vector<int>{1, 2, 3}));
    auto temporary = std::views::iota(0, 3) |
                     std::views::transform([](int n) { return std::vector{n, n + 10}; });
    auto flat = mt::flattened(temporary);
    auto saved = [&] {
        auto original = flat.begin();
        return original++;
    }();
    EXPECT_EQ(*saved, 0);
    ++saved;
    EXPECT_EQ(*saved, 10);
    ++saved;
    EXPECT_EQ(*saved, 1);
}

TEST(AuditRegression, AlgorithmsAcceptDistinctSentinels)
{
    int input[]{1, 2, 3, 4};
    auto range = std::ranges::subrange(std::counted_iterator(input, 4), std::default_sentinel);
    EXPECT_TRUE(mt::all(range, [](int n) { return n > 0; }));
    EXPECT_TRUE(mt::any(range, [](int n) { return n == 3; }));
    EXPECT_TRUE(mt::none(range, [](int n) { return n == 0; }));
    EXPECT_EQ(mt::count_if(range, [](int n) { return n % 2 == 0; }), 2);
    EXPECT_EQ(*mt::span_if(range, [](int n) { return n < 3; }), 3);
    EXPECT_EQ(*mt::break_if(range, [](int n) { return n == 3; }), 3);
    EXPECT_EQ(mt::map(range, [](int n) { return n * 2; }), (std::vector<int>{2, 4, 6, 8}));
    EXPECT_EQ(mt::reduce(range, 0, std::plus<>{}), 10);
    EXPECT_EQ(*mt::pfind(range, 3), 3);
    EXPECT_EQ(mt::pfind(range, 0), range.end());
    EXPECT_EQ(mt::merge(range, range), (std::vector<int>{1, 1, 2, 2, 3, 3, 4, 4}));
    EXPECT_EQ(mt::set_union(range, range), (std::vector<int>{1, 2, 3, 4}));
    EXPECT_EQ(mt::set_intersection(range, range), (std::vector<int>{1, 2, 3, 4}));
    EXPECT_EQ(mt::adjacent_difference(range), (std::vector<int>{1, 1, 1, 1}));
    EXPECT_EQ(mt::partition_copy(range, [](int n) { return n % 2 == 0; }).first,
              (std::vector<int>{2, 4}));
    EXPECT_EQ(mt::equal_range(range.begin(), range.end(), 3).first.base(), input + 2);
    EXPECT_EQ(mt::sort_sums(range, range).size(), 16u);
    EXPECT_EQ(mt::cartesian_product(range, range).size(), 16u);
    EXPECT_EQ(mt::mapcat(range, [&](int) { return range; }).size(), 16u);
}

struct NoDefault {
    int value;
    explicit NoDefault(int v) : value(v) {}
};

TEST(AuditRegression, ParallelResultsNeedNotBeDefaultConstructible)
{
    std::vector<int> input(5000, 1);
    auto mapped = mt::map(input, [](int v) { return NoDefault{v}; });
    EXPECT_EQ(mapped.size(), input.size());
    auto reduced = mt::reduce(mapped, NoDefault{0}, [](NoDefault a, NoDefault b) {
        return NoDefault{a.value + b.value};
    });
    EXPECT_EQ(reduced.value, 5000);
    auto flags = mt::map(input, [](int n) { return n == 1; });
    EXPECT_EQ(flags, std::vector<bool>(5000, true));
    std::fill(flags.begin(), flags.end(), false);
    mt::map(input.begin(), input.end(), flags.begin(), [](int n) { return n == 1; });
    EXPECT_EQ(flags, std::vector<bool>(5000, true));
}

TEST(AuditRegression, BucketSortHandlesExtremeFiniteValues)
{
    std::vector<double> input(5000);
    for (std::size_t i = 0; i < input.size(); ++i)
        input[i] = i % 2 ? 1e308 : -1e308;
    auto expected = input;
    std::sort(expected.begin(), expected.end());
    mt::partial_bucketsort(input);
    EXPECT_EQ(input, expected);
}

TEST(AuditRegression, NonpositiveCountsAreNoOps)
{
    std::array values{3, 1, 2};
    std::array<int, 3> buffer{};
    EXPECT_EQ(mt::sort_n_with_buffer(values.begin(), -3, buffer.begin()), values.begin());
    EXPECT_EQ(mt::sort_n_adaptive(values.begin(), -3, buffer.begin(), 3), values.begin());
    EXPECT_EQ(mt::power_unary(42, -1, [](int n) { return n + 1; }), 42);
    EXPECT_EQ(values, (std::array{3, 1, 2}));
}

TEST(AuditRegression, ModularMultiplicationHandlesMinimumSignedModulus)
{
    constexpr auto min = std::numeric_limits<long long>::min();
    mt::modulo_multiply<long long> multiply(min);
    EXPECT_EQ(multiply(-1, 1), std::numeric_limits<long long>::max());
    EXPECT_EQ(multiply(min, -1), 0);
    EXPECT_EQ(multiply(-2, -3), 6);
}

TEST(AuditRegression, IotaDoesNotIncrementPastTheLastValue)
{
    std::array<int, 2> values{};
    const auto max = std::numeric_limits<int>::max();
    mt::iota(values, max - 1);
    EXPECT_EQ(values, (std::array{max - 1, max}));
}

TEST(AuditRegression, ProxySortingAndCyclesSaveValues)
{
    std::vector<bool> values{true, false, true, false};
    mt::binary_insertion_sort_n(values.begin(), values.size());
    EXPECT_EQ(values, (std::vector<bool>{false, false, true, true}));
    values = {true, false, false};
    mt::cycle_from(values.begin(),
                   [&](auto it) { return it + 1 == values.end() ? values.begin() : it + 1; });
    EXPECT_EQ(values, (std::vector<bool>{false, false, true}));
}

TEST(AuditRegression, GlobalReplacementSupportsAliasingViews)
{
    std::string value = "abcabcabcabcabcabcabcabcabcabc";
    std::string_view from(value.data(), 3);
    std::string_view to(value.data() + 1, 2);
    mt::gsub(value, from, to);
    EXPECT_EQ(value, "bcbcbcbcbcbcbcbcbcbc");
    EXPECT_FALSE(mt::vowel{}('\0'));
    EXPECT_TRUE(mt::vowel{}('A'));
}

TEST(AuditRegression, RotatingTraversalRestoresRootParent)
{
    mt::btree<int> tree;
    auto root = tree.set_root(1);
    auto left = tree.add_left(root, 2);
    tree.add_right(root, 3);
    tree.add_left(left, 4);
    EXPECT_EQ(mt::weight_rotating(root), 4u);
    EXPECT_FALSE(mt::has_predecessor(root));
    EXPECT_EQ(mt::weight_rotating(left), 2u);
    EXPECT_EQ(mt::predecessor(left), root);
    EXPECT_EQ(mt::weight(root), 4u);
}

TEST(AuditRegression, NumericDistanceAcrossSignedBoundary)
{
    const auto boundary = static_cast<std::uint64_t>(std::numeric_limits<std::ptrdiff_t>::max());
    mt::numeric_iterator<std::uint64_t> low{boundary}, high{boundary + 1};
    EXPECT_EQ(high - low, 1);
    EXPECT_EQ(low - high, -1);
    EXPECT_EQ(mt::numeric_range(boundary, boundary + 1).size(), 1);
    const auto min = std::numeric_limits<std::ptrdiff_t>::min();
    mt::numeric_iterator<std::ptrdiff_t> value{min};
    value -= min;
    EXPECT_EQ(*value, 0);
}

struct ThrowingMove {
    static inline bool fail = false;
    int value = 0;
    explicit ThrowingMove(int v = 0) : value(v) {}
    ThrowingMove(const ThrowingMove&) = default;
    ThrowingMove(ThrowingMove&& other) : value(other.value)
    {
        if (fail)
            throw std::runtime_error("move");
    }
    ThrowingMove& operator=(const ThrowingMove&) = default;
    ThrowingMove& operator=(ThrowingMove&&) = default;
    friend bool operator<(const ThrowingMove& a, const ThrowingMove& b)
    {
        return a.value < b.value;
    }
};

TEST(AuditRegression, PriorityQueueFailedPushDoesNotPublishAHandle)
{
    mt::dynamic_pqueue<ThrowingMove> queue;
    ThrowingMove::fail = true;
    EXPECT_THROW(queue.push(ThrowingMove{1}), std::runtime_error);
    ThrowingMove::fail = false;
    EXPECT_TRUE(queue.empty());
    EXPECT_FALSE(queue.contains(0));
    const auto handle = queue.push(ThrowingMove{2});
    queue.pop();
    ThrowingMove::fail = true;
    EXPECT_THROW(queue.push(ThrowingMove{3}), std::runtime_error);
    ThrowingMove::fail = false;
    EXPECT_FALSE(queue.contains(handle));
    EXPECT_TRUE(queue.empty());
    const auto reused = queue.push(ThrowingMove{4});
    EXPECT_TRUE(queue.contains(reused));
    EXPECT_EQ(queue.top().value, 4);
}

TEST(AuditRegression, ZeroPriorityQueuePrintWidthDoesNotDivideByZero)
{
    std::priority_queue<int> queue;
    queue.push(1);
    queue.push(2);
    std::ostringstream output;
    mt::print(queue, output, 0);
    EXPECT_EQ(output.str(), "2 1 \n");
}

TEST(AuditRegression, MapAcceptsMutableCallables)
{
    std::vector<int> input(5000, 3);
    const auto result = mt::map(input, [factor = 2](int n) mutable { return n * factor; });
    EXPECT_EQ(result, std::vector<int>(5000, 6));
}

struct NothrowMoveThrowingCopy {
    int value;
    explicit NothrowMoveThrowingCopy(int v) noexcept : value(v) {}
    NothrowMoveThrowingCopy(const NothrowMoveThrowingCopy&)
    {
        throw std::runtime_error("unexpected copy");
    }
    NothrowMoveThrowingCopy(NothrowMoveThrowingCopy&&) noexcept = default;
    NothrowMoveThrowingCopy& operator=(const NothrowMoveThrowingCopy&) = delete;
    NothrowMoveThrowingCopy& operator=(NothrowMoveThrowingCopy&&) noexcept = default;
};

TEST(AuditRegression, HashTableMovesNothrowTypesOnRehash)
{
    mt::htable<int, NothrowMoveThrowingCopy> table;
    for (int i = 0; i < 64; ++i) {
        EXPECT_TRUE(table.insert(i, NothrowMoveThrowingCopy{i * 3}));
    }
    EXPECT_EQ(table.size(), 64u);
    for (int i = 0; i < 64; ++i) {
        ASSERT_NE(table.find(i), nullptr);
        EXPECT_EQ(table.find(i)->value, i * 3);
    }
}

TEST(AuditRegression, ConstexprAlgorithmsAndContainers)
{
    static_assert(mt::stein_gcd(48, 18) == 6);
    constexpr auto eg = mt::extended_gcd(48, 18);
    static_assert(std::get<0>(eg) == 6 && 48 * std::get<1>(eg) + 18 * std::get<2>(eg) == 6);
    static_assert(mt::digit_sum(12345) == 15);
    static_assert(mt::digit_sum("a1b2c3") == 6);
    static_assert(mt::contains("hello", "ell"));
    static_assert(mt::contains("hello", 'o'));
    static_assert(mt::numeric_range(10, 5).empty());
    static_assert(mt::numeric_range(10, 5).size() == 0);
    static_assert(mt::numeric_range(2, 6).size() == 4);

    constexpr auto sorted_ok = [] {
        std::array<int, 6> a{5, 2, 4, 1, 6, 3};
        mt::binary_insertion_sort_n(a.begin(), a.size());
        return a == std::array<int, 6>{1, 2, 3, 4, 5, 6};
    }();
    static_assert(sorted_ok);

    constexpr auto merge_ok = [] {
        std::array<int, 6> a{1, 4, 6, 2, 3, 5};
        std::array<int, 2> buf{};
        if (mt::merge_n_adaptive(a.begin(), 3, a.begin() + 3, 3, buf.begin(), 0) != a.end()) {
            return false;
        }
        if (a != std::array<int, 6>{1, 2, 3, 4, 5, 6}) {
            return false;
        }
        std::array<int, 6> b{1, 4, 6, 2, 3, 5};
        if (mt::merge_n_adaptive(b.begin(), 3, b.begin() + 3, 3, buf.begin(), 2) != b.end()) {
            return false;
        }
        return b == std::array<int, 6>{1, 2, 3, 4, 5, 6};
    }();
    static_assert(merge_ok);

    constexpr auto reverse_and_er_ok = [] {
        std::array<int, 5> a{1, 2, 2, 3, 4};
        auto [lo, hi] = mt::equal_range_n(a.begin(), 5, 2);
        if (lo - a.begin() != 1 || hi - a.begin() != 3) {
            return false;
        }
        mt::reverse_n(a.begin(), 5);
        return a == std::array<int, 5>{4, 3, 2, 2, 1};
    }();
    static_assert(reverse_and_er_ok);

    constexpr auto dsu_and_nd_ok = [] {
        mt::disjoint_set dsu(4);
        dsu.unite(0, 2);
        dsu.unite(2, 3);
        if (!dsu.connected(0, 3) || dsu.connected(0, 1)) {
            return false;
        }
        mt::vector_2d<int> m(2, 3, 0);
#if defined(__cpp_multidimensional_subscript) && __cpp_multidimensional_subscript >= 202110L
        m[1, 2] = 7;
        if (m[1, 2] != 7) {
            return false;
        }
#else
        m(1, 2) = 7;
        if (m(1, 2) != 7) {
            return false;
        }
#endif
        mt::vector_3d<int> v3(2, 2, 2, 0);
#if defined(__cpp_multidimensional_subscript) && __cpp_multidimensional_subscript >= 202110L
        v3[1, 0, 1] = 9;
        if (v3[1, 0, 1] != 9) {
            return false;
        }
#else
        v3(1, 0, 1) = 9;
        if (v3(1, 0, 1) != 9) {
            return false;
        }
#endif
        std::array<int, 4> arr{10, 20, 30, 40};
        mt::array_slice<const int> sl(arr.data(), arr.size());
        return sl.size() == 4 && sl.back() == 40;
    }();
    static_assert(dsu_and_nd_ok);

    constexpr auto str_ok = [] {
        std::string s = "aa ba";
        mt::gsub(s, "a", "x");
        return s == "xx bx" && mt::matches("hello", "ell") == std::vector<std::size_t>{1};
    }();
    static_assert(str_ok);
    EXPECT_TRUE(str_ok);
}

TEST(AuditRegression, ExtendedGcdHandlesNegativeInputs)
{
    for (int a : {-48, -18, -7, 0, 7, 18, 48}) {
        for (int b : {-48, -18, -7, 0, 7, 18, 48}) {
            const auto [g, x, y] = mt::extended_gcd(a, b);
            EXPECT_GE(g, 0);
            EXPECT_EQ(g, std::gcd(a, b));
            EXPECT_EQ(a * x + b * y, g);
        }
    }
}

TEST(AuditRegression, IterateNDoesNotOverInvoke)
{
    int calls = 0;
    auto inc = [&](int x) {
        ++calls;
        return x + 1;
    };
    EXPECT_EQ(mt::iterate_n(0, 10, inc), std::vector<int>{});
    EXPECT_EQ(calls, 0);
    EXPECT_EQ(mt::iterate_n(1, 10, inc), (std::vector<int>{10}));
    EXPECT_EQ(calls, 0);
    EXPECT_EQ(mt::iterate_n(5, 10, inc), (std::vector<int>{10, 11, 12, 13, 14}));
    EXPECT_EQ(calls, 4);
}

struct SinglePassPairIter {
    using iterator_concept = std::input_iterator_tag;
    using iterator_category = std::input_iterator_tag;
    using value_type = std::pair<int, int>;
    using difference_type = std::ptrdiff_t;

    const std::vector<value_type>* data = nullptr;
    std::size_t idx = 0;
    std::vector<int>* deref_counts = nullptr;

    value_type operator*() const
    {
        ++(*deref_counts)[idx];
        return (*data)[idx];
    }
    SinglePassPairIter& operator++()
    {
        ++idx;
        return *this;
    }
    SinglePassPairIter operator++(int)
    {
        auto tmp = *this;
        ++*this;
        return tmp;
    }
    friend bool operator==(const SinglePassPairIter& a, const SinglePassPairIter& b)
    {
        return a.idx == b.idx;
    }
};

TEST(AuditRegression, UnzipReadsInputIteratorOnce)
{
    const std::vector<std::pair<int, int>> pairs{{1, 10}, {2, 20}, {3, 30}};
    std::vector<int> counts(pairs.size(), 0);
    SinglePassPairIter first{&pairs, 0, &counts};
    SinglePassPairIter last{&pairs, pairs.size(), &counts};
    std::vector<int> xs(3), ys(3);
    auto [ox, oy] = mt::unzip(first, last, xs.begin(), ys.begin());
    EXPECT_EQ(ox, xs.end());
    EXPECT_EQ(oy, ys.end());
    EXPECT_EQ(xs, (std::vector<int>{1, 2, 3}));
    EXPECT_EQ(ys, (std::vector<int>{10, 20, 30}));
    EXPECT_EQ(counts, (std::vector<int>{1, 1, 1}));
}

TEST(AuditRegression, MergeNAdaptiveZeroSmallBufferAndForwardList)
{
    using Item = std::pair<int, int>;
    auto by_key = [](const Item& a, const Item& b) { return a.first < b.first; };
    for (int n0 : {0, 1, 2, 5, 11}) {
        for (int n1 : {0, 1, 3, 7, 13}) {
            std::vector<Item> base;
            for (int i = 0; i < n0; ++i)
                base.emplace_back((i * 3) % 7, i);
            std::stable_sort(base.begin(), base.end(), by_key);
            std::vector<Item> right;
            for (int i = 0; i < n1; ++i)
                right.emplace_back((i * 5 + 1) % 7, 100 + i);
            std::stable_sort(right.begin(), right.end(), by_key);
            base.insert(base.end(), right.begin(), right.end());

            auto expected = base;
            std::inplace_merge(expected.begin(), expected.begin() + n0, expected.end(), by_key);

            for (int n_buf : {0, 1, 2, 4, 20}) {
                auto actual = base;
                std::vector<Item> buf(static_cast<std::size_t>(std::max(1, n_buf)));
                auto end_it = mt::merge_n_adaptive(actual.begin(), n0, actual.begin() + n0, n1,
                                                   buf.begin(), n_buf, by_key);
                EXPECT_EQ(end_it, actual.end());
                EXPECT_EQ(actual, expected);
            }

            std::forward_list<Item> fl(base.begin(), base.end());
            auto mid = std::next(fl.begin(), n0);
            std::vector<Item> buf(2);
            auto fl_end = mt::merge_n_adaptive(fl.begin(), n0, mid, n1, buf.begin(), 0, by_key);
            EXPECT_EQ(fl_end, fl.end());
            EXPECT_EQ(std::vector<Item>(fl.begin(), fl.end()), expected);
        }
    }
}

TEST(AuditRegression, RopeBalancedUnderSequentialAppends)
{
    mt::rope r;
    mt::rope snapshot;
    for (int i = 0; i < 20000; ++i) {
        r.append("ab");
        if (i == 9) {
            snapshot = r;
        }
    }
    EXPECT_EQ(r.size(), 40000u);
    EXPECT_LT(r.height(), 64u);
    EXPECT_EQ(r[0], 'a');
    EXPECT_EQ(r[39999], 'b');
    const std::string flat = r.to_string();
    EXPECT_EQ(flat.size(), 40000u);
    EXPECT_EQ(flat.substr(0, 6), "ababab");
    EXPECT_EQ(snapshot.size(), 20u);
    EXPECT_EQ(snapshot.to_string(), "abababababababababab");
}

TEST(AuditRegression, HashTableTombstoneChurnClearReserve)
{
    mt::htable<int, int> table;
    table.reserve(32);
    for (int i = 0; i < 10000; ++i) {
        ASSERT_TRUE(table.insert(i, i * 2));
        ASSERT_NE(table.find(i), nullptr);
        EXPECT_EQ(*table.find(i), i * 2);
        ASSERT_TRUE(table.erase(i));
        EXPECT_EQ(table.find(i), nullptr);
    }
    EXPECT_TRUE(table.empty());
    for (int i = 0; i < 100; ++i) {
        EXPECT_TRUE(table.insert(i, i));
    }
    table.clear();
    EXPECT_TRUE(table.empty());
    EXPECT_EQ(table.find(0), nullptr);
    EXPECT_TRUE(table.insert(0, 99));
    ASSERT_NE(table.find(0), nullptr);
    EXPECT_EQ(*table.find(0), 99);
}

TEST(AuditRegression, QuadtreeMovedFromAndSize)
{
    mt::quadtree tree({0, 0, 100, 100});
    EXPECT_TRUE(tree.empty());
    EXPECT_TRUE(tree.insert({10, 10}));
    EXPECT_TRUE(tree.insert({90, 90}));
    EXPECT_EQ(tree.size(), 2u);
    auto moved = std::move(tree);
    EXPECT_TRUE(tree.empty());
    EXPECT_EQ(tree.size(), 0u);
    EXPECT_FALSE(tree.insert({10, 10}));
    EXPECT_TRUE(tree.query({0, 0, 100, 100}).empty());
    EXPECT_EQ(moved.size(), 2u);
    EXPECT_EQ(moved.query({0, 0, 100, 100}).size(), 2u);
}

TEST(AuditRegression, BtreeIsSuccessorOnRootAndEmpty)
{
    mt::btree<int> tree;
    EXPECT_TRUE(tree.empty());
    EXPECT_FALSE(mt::is_left_successor(tree.root()));
    EXPECT_FALSE(mt::is_right_successor(tree.root()));
    auto r = tree.set_root(1);
    EXPECT_FALSE(mt::is_left_successor(r));
    EXPECT_FALSE(mt::is_right_successor(r));
    auto l = tree.add_left(r, 2);
    auto ri = tree.add_right(r, 3);
    EXPECT_TRUE(mt::is_left_successor(l));
    EXPECT_FALSE(mt::is_right_successor(l));
    EXPECT_TRUE(mt::is_right_successor(ri));
    EXPECT_FALSE(mt::is_left_successor(ri));
}

TEST(AuditRegression, VectorNdMultidimensionalSubscriptAndBounds)
{
    mt::vector_2d<int> m(3, 4, 0);
    mt::grid<int> g(2, 2, 1);
    mt::vector_3d<int> v3(2, 3, 4, 0);
#if defined(__cpp_multidimensional_subscript) && __cpp_multidimensional_subscript >= 202110L
    m[2, 3] = 42;
    EXPECT_EQ((m[2, 3]), 42);
    g[1, 0] = 9;
    EXPECT_EQ((g[1, 0]), 9);
    v3[1, 2, 3] = 77;
    EXPECT_EQ((v3[1, 2, 3]), 77);
#endif
    EXPECT_EQ(v3.extent(0), 2u);
    EXPECT_EQ(v3.extent(1), 3u);
    EXPECT_EQ(v3.extent(2), 4u);
    EXPECT_THROW((void)v3.extent(3), std::out_of_range);
}

TEST(AuditRegression, IteratorsEdgeCasesAndSizes)
{
    // Inverted numeric_range
    auto inv = mt::numeric_range(10, 5);
    EXPECT_TRUE(inv.empty());
    EXPECT_EQ(inv.size(), 0);
    EXPECT_EQ(inv.begin(), inv.end());

    // unfold_iterator compares yielded value as well as state
    auto step = [](int s) -> std::optional<std::pair<int, int>> {
        if (s == 0)
            return std::pair{10, 99};
        if (s == 1)
            return std::pair{20, 99};
        return std::nullopt;
    };
    mt::unfold_iterator it_a{step, 0};
    mt::unfold_iterator it_b{step, 1};
    EXPECT_NE(it_a, it_b);

    // Moved-from counting_output_iterator
    mt::counting_output_iterator out;
    *out = 1;
    auto moved_out = std::move(out);
    EXPECT_EQ(moved_out.count(), 1u);
    EXPECT_EQ(out.count(), 0u);
    *out = 2;
    EXPECT_EQ(out.count(), 0u);

    // edge_range on forward_list
    std::forward_list<int> fl{1, 2, 3, 4};
    std::vector<std::pair<int, int>> collected;
    for (auto e : mt::edges(fl)) {
        collected.push_back(e);
    }
    EXPECT_EQ(collected, (std::vector<std::pair<int, int>>{{1, 2}, {2, 3}, {3, 4}}));

    // step_range, window_range, chunk_range sizes
    std::vector<int> v{1, 2, 3, 4, 5};
    EXPECT_EQ(mt::step(v, 2).size(), 3);
    EXPECT_EQ(mt::step(v, 0).size(), 0);
    EXPECT_TRUE(mt::step(v, 0).empty());
    EXPECT_EQ(mt::windows(v, 3).size(), 3);
    EXPECT_EQ(mt::windows(v, 10).size(), 0);
    EXPECT_EQ(mt::chunks(v, 2).size(), 3);
    EXPECT_EQ(mt::chunks(v, 0).size(), 0);
}

TEST(AuditRegression, StringExtCharconvGsubAndFastErase)
{
    // Linear gsub with expansion, shrinking, equal-length, and self-aliasing
    std::string big(10000, 'a');
    mt::gsub(big, "a", "xy");
    EXPECT_EQ(big.size(), 20000u);
    EXPECT_EQ(big.substr(0, 6), "xyxyxy");

    std::string eq = "ababa";
    mt::gsub(eq, "a", "z");
    EXPECT_EQ(eq, "zbzbz");

    std::string self = "abc";
    mt::gsub(self, self, "1234");
    EXPECT_EQ(self, "1234");

    // charconv fast paths in from_string / to_string
    EXPECT_EQ(mt::from_string<int>("  +42  "), 42);
    EXPECT_EQ(mt::from_string<int>("-123"), -123);
    EXPECT_EQ(mt::from_string<double>("  +3.5  "), 3.5);
    EXPECT_THROW((void)mt::from_string<int>("+-1"), std::invalid_argument);
    EXPECT_THROW((void)mt::from_string<int>("++1"), std::invalid_argument);
    EXPECT_THROW((void)mt::from_string<int>("+"), std::invalid_argument);
    EXPECT_THROW((void)mt::from_string<int>("42x"), std::invalid_argument);
    EXPECT_THROW((void)mt::from_string<int>("999999999999999999999"), std::invalid_argument);
    EXPECT_EQ(mt::to_string(-42), "-42");
    EXPECT_EQ(mt::to_string(0u), "0");

    EXPECT_EQ(mt::count_digits("a1b23c"), 3u);
    EXPECT_EQ(mt::count_letters("a1b23c"), 3u);

    // fast_erase on last element (no self-move)
    std::vector<std::string> vs{"first", "last"};
    mt::fast_erase(vs, 1);
    EXPECT_EQ(vs, (std::vector<std::string>{"first"}));
    mt::fast_erase(vs, 0);
    EXPECT_TRUE(vs.empty());
}

TEST(AuditRegression, ParallelBucketSortAndPfindEdgeCases)
{
    std::vector<double> big(10000);
    for (std::size_t i = 0; i < big.size(); ++i) {
        big[i] = static_cast<double>((i * 7919) % 10000) * 0.25 - 500.0;
    }
    auto expected = big;
    std::sort(expected.begin(), expected.end());
    mt::partial_bucketsort(big);
    EXPECT_EQ(big, expected);

    // Non-finite floats fall back cleanly without UB
    std::vector<double> nonfinite{1.0, std::numeric_limits<double>::infinity(), -2.0,
                                  -std::numeric_limits<double>::infinity(), 0.0};
    mt::partial_bucketsort(nonfinite);
    EXPECT_TRUE(std::is_sorted(nonfinite.begin(), nonfinite.end()));

    // pfind_if returns the leftmost matching element even with multiple matches across threads
    std::vector<int> hay(20000, 0);
    hay[123] = 7;
    hay[15000] = 7;
    auto found = mt::pfind_if(hay.begin(), hay.end(), [](int x) { return x == 7; });
    EXPECT_EQ(found - hay.begin(), 123);
}

}  // namespace

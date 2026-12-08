#pragma once

#include <array>
#include <cstddef>
#include <memory>
#include <numeric>
#include <utility>
#include <vector>

namespace mt {

struct point_2d {
    double x = 0;
    double y = 0;
};

struct rect_2d {
    double x0 = 0;
    double y0 = 0;
    double x1 = 0;
    double y1 = 0;

    [[nodiscard]] constexpr bool contains(point_2d p) const noexcept
    {
        return p.x >= x0 && p.x < x1 && p.y >= y0 && p.y < y1;
    }

    [[nodiscard]] constexpr bool intersects(rect_2d o) const noexcept
    {
        return x0 < o.x1 && x1 > o.x0 && y0 < o.y1 && y1 > o.y0;
    }
};

/// Point quadtree. Nodes split at `capacity` points into four contiguous quadrants.
///
/// Example:
///   mt::quadtree q({0, 0, 100, 100});
///   q.insert({10, 10});
///   auto hits = q.query({0, 0, 20, 20});
class quadtree {
    static constexpr std::size_t capacity = 4;

    struct node {
        rect_2d box;
        double mx = 0;
        double my = 0;
        std::vector<point_2d> points;
        std::unique_ptr<std::array<node, 4>> children;  // 0: nw, 1: ne, 2: sw, 3: se

        explicit node(rect_2d b) : box(b) {}

        [[nodiscard]] bool divided() const noexcept { return static_cast<bool>(children); }

        bool divide()
        {
            const double mid_x = std::midpoint(box.x0, box.x1);
            const double mid_y = std::midpoint(box.y0, box.y1);
            if (!(box.x0 < mid_x && mid_x < box.x1 && box.y0 < mid_y && mid_y < box.y1)) {
                return false;
            }
            children = std::make_unique<std::array<node, 4>>(std::array<node, 4>{
                node{rect_2d{box.x0, mid_y, mid_x, box.y1}},
                node{rect_2d{mid_x, mid_y, box.x1, box.y1}},
                node{rect_2d{box.x0, box.y0, mid_x, mid_y}},
                node{rect_2d{mid_x, box.y0, box.x1, mid_y}},
            });
            mx = mid_x;
            my = mid_y;
            return true;
        }

        [[nodiscard]] std::size_t child_index(point_2d p) const noexcept
        {
            return (p.y < my ? std::size_t{2} : std::size_t{0}) +
                   (p.x >= mx ? std::size_t{1} : std::size_t{0});
        }
    };

    std::unique_ptr<node> root_;
    std::size_t size_ = 0;

    static bool insert_into(node& n, point_2d p)
    {
        if (!n.box.contains(p)) {
            return false;
        }
        if (!n.divided()) {
            if (n.points.size() < capacity) {
                n.points.push_back(p);
                return true;
            }
            if (!n.divide()) {
                n.points.push_back(p);
                return true;
            }
            // Keep existing points here. Queries visit both this node and its
            // children, and failed child insertion cannot duplicate old points.
        }
        if (insert_into((*n.children)[n.child_index(p)], p)) {
            return true;
        }
        n.points.push_back(p);
        return true;
    }

    static void query_into(const node& n, rect_2d range, std::vector<point_2d>& out)
    {
        if (!n.box.intersects(range)) {
            return;
        }
        for (point_2d p : n.points) {
            if (range.contains(p)) {
                out.push_back(p);
            }
        }
        if (n.divided()) {
            for (const auto& child : *n.children) {
                query_into(child, range, out);
            }
        }
    }

public:
    explicit quadtree(rect_2d bounds) : root_(std::make_unique<node>(bounds)) {}

    quadtree(quadtree&& other) noexcept
        : root_(std::move(other.root_)),
          size_(std::exchange(other.size_, 0))
    {}

    quadtree& operator=(quadtree&& other) noexcept
    {
        if (this != &other) {
            root_ = std::move(other.root_);
            size_ = std::exchange(other.size_, 0);
        }
        return *this;
    }

    [[nodiscard]] std::size_t size() const noexcept { return size_; }
    [[nodiscard]] bool empty() const noexcept { return size_ == 0; }

    bool insert(point_2d p)
    {
        if (!root_) {
            return false;
        }
        if (insert_into(*root_, p)) {
            ++size_;
            return true;
        }
        return false;
    }

    [[nodiscard]] std::vector<point_2d> query(rect_2d range) const
    {
        std::vector<point_2d> out;
        if (root_) {
            query_into(*root_, range, out);
        }
        return out;
    }
};

}  // namespace mt

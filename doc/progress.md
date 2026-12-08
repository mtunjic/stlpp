# Plan / progress

Checked items have tests. Open items are not done.

## Algorithms

- [x] binary_counter
- [x] split
- [x] join
- [x] random
- [x] slice
- [x] random_iota
- [x] apply
- [x] apply_until
- [x] find_all
- [x] find_if_n
- [x] find_backward_if_n
- [x] find_backward
- [x] find_backward_if
- [x] find_backward_if_not
- [x] remove_if_not
- [x] remove_if_not_backward
- [x] reverse_n
- [x] reverse_until
- [x] reverse_n_with_buffer
- [x] swap_ranges_n
- [x] partition_point_n
- [x] stable_partition_position
- [x] copy_n
- [x] copy_n_with_buffer
- [x] slide
- [x] gather
- [x] min_max
- [x] stein_gcd
- [x] extended_gcd
- [x] binary_insertion_sort_n
- [x] upper_bound_n
- [x] sort_sums
- [x] sort_subrange
- [x] median_sort
- [x] zip
- [x] unzip
- [x] zip_with
- [x] zip_n
- [x] skip
- [x] skip_while
- [x] take
- [x] take_while
- [x] pairwise
- [x] concat
- [x] transpose
- [x] intercalate
- [x] group
- [x] lines
- [x] unlines
- [x] words
- [x] unwords
- [x] starts_with
- [x] ends_with
- [x] shift_by
- [x] border
- [x] matches
- [x] next_combination

## EoP / Lisp / Haskell extras

- [x] power
- [x] scan
- [x] exclusive_scan
- [x] unfold
- [x] iterate_n
- [x] span_if
- [x] break_if
- [x] split_at
- [x] mapcat
- [x] flatten
- [x] all
- [x] any
- [x] none
- [x] count_if
- [x] collision_point
- [x] lower_bound_n
- [x] merge
- [x] set_union
- [x] set_intersection
- [x] map_accum
- [x] group_by
- [x] inner_product
- [x] adjacent_difference
- [x] partition_copy
- [x] cartesian_product
- [x] next_permutation
- [x] set_difference
- [x] set_symmetric_difference
- [x] k_way_merge
- [x] quickselect_n
- [x] sieve_of_eratosthenes
- [x] gallop_lower_bound
- [x] reservoir_sample
- [x] edit_distance

## Graph algorithms

- [x] bfs
- [x] topological_sort
- [x] dijkstra
- [x] kruskal_mst
- [x] tarjan_scc

## Hybrid, parallel and adaptive

- [x] psort
- [x] partial_bucketsort
- [x] radix_sort
- [x] map
- [x] reduce
- [x] fold
- [x] pfind
- [ ] dual-GPU partial_bucketsort
- [ ] CUDA scan
- [ ] CUDA power
- [ ] CUDA map
- [ ] CUDA reduce

## Containers

- [x] tape
- [x] rope
- [x] array_slice
- [x] htable
- [x] grid
- [x] vector_2d
- [x] vector_3d
- [x] graph
- [x] weighted_graph
- [x] csr_graph
- [x] dynamic_pqueue
- [x] quadtree
- [x] zipper
- [x] ring_buffer
- [x] disjoint_set
- [x] segment_tree
- [x] fenwick_tree
- [x] sparse_table
- [x] radix_trie
- [x] bloom_filter
- [x] lru_cache

## Thread-safe Container Adaptors

- [x] ts_stack
- [x] ts_queue
- [x] ts_priority_queue

## Iterator Adaptors

- [x] numeric_iterator
- [x] step_iterator
- [x] edge_iterator
- [x] transform_iterator
- [x] filter_iterator
- [x] zip_iterator
- [x] flatten_iterator
- [x] window_iterator
- [x] chunk_iterator
- [x] cycle_iterator
- [x] unfold_iterator
- [x] counting_output_iterator

## Functors

- [x] conversion
- [x] square_root
- [x] vowel
- [x] multiplies
- [x] divides
- [x] cube_root_pow
- [x] root
- [x] norm
- [x] digit
- [x] plus
- [x] minimum
- [x] less_than
- [x] greater_than
- [x] to_lower
- [x] to_upper
- [x] non_letter
- [x] is_zero
- [x] is_positive
- [x] halve_non_negative
- [x] is_odd
- [x] is_even
- [x] modulo_multiply
- [x] identity_element
- [x] printer

## Vector ext

- [x] keep_if
- [x] keep_if_not
- [x] delete_if
- [x] delete_if_not
- [x] distinct
- [x] fast_erase
- [x] read
- [x] read_nums

## String ext

- [x] trim
- [x] trim_left
- [x] trim_right
- [x] trim_right_if
- [x] trim_left_if
- [x] left_pad
- [x] right_pad
- [x] center
- [x] to_lower
- [x] to_title
- [x] to_upper
- [x] to_upper_copy
- [x] to_lower_copy
- [x] chop
- [x] chomp
- [x] count
- [x] repeat
- [x] replace
- [x] replace_copy
- [x] reverse
- [x] reverse_copy
- [x] gsub
- [x] gsub_copy
- [x] contains
- [x] contains_any
- [x] to
- [x] from_string
- [x] to_string
- [x] to_int
- [x] to_single
- [x] to_double
- [x] remove
- [x] remove_if
- [x] remove_if_not
- [x] remove_copy_if_not
- [x] has_prefix
- [x] has_suffix
- [x] is_digit
- [x] is_palindrome
- [x] is_alpha
- [x] compare_by
- [x] eq_ignore_case
- [x] pluralize
- [x] split
- [x] split_copy
- [x] join
- [x] join_copy
- [x] has_char
- [x] repeat_char
- [x] to_chars
- [x] random_string
- [x] setdelim
- [x] letters_copy
- [x] numbers_copy
- [x] floats_copy
- [x] count_digits
- [x] count_letters
- [x] sanitize
- [x] sanitize_copy
- [x] capitalize
- [x] strip
- [x] strip_copy
- [x] crypt

## Utils

- [x] to_map
- [x] to_list
- [x] to_array
- [x] stopwatch
- [x] thread_guard
- [x] join_threads
- [x] print
- [x] digit_sum
- [x] randomize
- [x] pick_a_number
- [x] wait
- [x] bench

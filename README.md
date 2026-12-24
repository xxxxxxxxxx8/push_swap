# push_swap

A C program that sorts numbers with two stacks and a short list of allowed moves, and tries to need as few of them as it can.

![A hundred coloured bars move between two piles until they form a neat pyramid](docs/sorting.webp)

**[Watch it sort in your browser](https://xxxxxxxxxx8.github.io/push_swap/)**, with as many numbers as you like, or your own.

## Try it

```sh
git clone https://github.com/xxxxxxxxxx8/push_swap.git
cd push_swap
make
./push_swap 3 2 1
```

It answers with the moves, one per line:

```
sa
rra
```

`make bonus` builds a second program that plays the moves back and tells you if the numbers really end up sorted:

```sh
make bonus
./push_swap 42 -7 1337 0 | ./checker 42 -7 1337 0
```

## The moves

All numbers start on stack `a`. Stack `b` is empty.

| Move | What it does |
| --- | --- |
| `sa` `sb` `ss` | Swap the top two numbers of one stack, or of both |
| `pa` `pb` | Push the top number to `a`, or to `b` |
| `ra` `rb` `rr` | Move the top number to the bottom |
| `rra` `rrb` `rrr` | Bring the bottom number back to the top |

## How it sorts

First, every number gets its place in the sorted order: 0 for the smallest, 1 for the next, and so on. From there, only the places matter.

1. **Over to `b`.** A window slides over the places, starting with the smallest. If the top number fits in the window, it goes to `b`. The lower ones then rotate to the bottom, so `b` ends up in the shape of an hourglass: big numbers at both ends, small ones in the middle.
2. **Back to `a`.** The biggest number is now always close to one of the ends. The program goes the shorter way round, pushes it back, and repeats.

Up to five numbers have their own short solutions.

| Numbers | Moves on average | Most moves | The school's limit |
| ---: | ---: | ---: | ---: |
| 3 | 1 | 2 | 3 |
| 5 | 7 | 10 | 12 |
| 100 | 565 | 624 | 700 |
| 500 | 5092 | 5364 | 5500 |

For 3 and 5 numbers that covers every possible order. For 100 and 500 it is a thousand random lists each. [`python3 tests/measure.py`](tests/measure.py) counts them again on your machine, which takes about a minute.

## The browser version

The page runs this same C code. [Zig](https://ziglang.org/) turns it into WebAssembly, and [`web/play.js`](web/play.js) plays the moves it prints.

```sh
pip install ziglang
web/build.sh
python3 -m http.server --directory site
```

## Good reading

- [Sorting algorithms](https://en.wikipedia.org/wiki/Sorting_algorithm), and why most of them don't fit two stacks
- [Stacks](https://en.wikipedia.org/wiki/Stack_(abstract_data_type)), the data structure this is all about
- [WebAssembly](https://developer.mozilla.org/en-US/docs/WebAssembly), for the part that runs in your browser

Written for the push_swap project at 1337, the 42 school in Morocco.

"""Sorts random numbers, lets the checker judge every run, and counts the moves. Build first: make && make bonus"""
import itertools
import random
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
RUNS = 1000

random.seed(42)


def moves(numbers):
    args = [str(number) for number in numbers]
    found = subprocess.run([HERE / 'push_swap', *args], capture_output=True, text=True).stdout
    verdict = subprocess.run([HERE / 'checker', *args], input=found, capture_output=True, text=True).stdout
    if verdict.strip() != 'OK':
        raise SystemExit(f'Not sorted: {" ".join(args)}')
    return found.count('\n')


def shuffled(count):
    return [random.sample(range(-10_000, 10_000), count) for _ in range(RUNS)]


lists = {
    3: itertools.permutations(range(3)),
    5: itertools.permutations(range(5)),
    100: shuffled(100),
    500: shuffled(500),
}
with ThreadPoolExecutor() as pool:
    for count, numbers in lists.items():
        results = list(pool.map(moves, numbers))
        print(f'{count:>3} numbers, {len(results)} runs: {sum(results) / len(results):.0f} moves on average, {max(results)} at most')

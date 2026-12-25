"""Checks which lists of numbers the program takes and which it refuses. Build first: make"""
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent

TAKEN = [
    '3 2 1', '+3 -2 1', '2147483647 -2147483648 0', '1 000000000000000000000000000002', '5',
]
REFUSED = [
    '', 'one two', '3 1 3', '1 2,5', '--1 2', '1 -', '01 1',
    '2147483648 1', '-2147483649 1', '-21474836480 1', '4294967297 2', '99999999999 1',
    '9223372036854775808 1', '18446744073709551617 5', '-18446744073709551617 5', '1' + '0' * 60 + ' 1',
]


def refused(numbers):
    run = subprocess.run([HERE / 'push_swap', numbers], capture_output=True, text=True)
    return run.stderr == 'Error\n' and run.stdout == '' and run.returncode != 0


wrong = [f'refused: {numbers!r}' for numbers in TAKEN if refused(numbers)]
wrong += [f'taken: {numbers!r}' for numbers in REFUSED if not refused(numbers)]
if wrong:
    raise SystemExit('\n'.join(['These lists should have the opposite answer.', *wrong]))
print(f'{len(TAKEN)} lists taken, {len(REFUSED)} refused, all as expected')

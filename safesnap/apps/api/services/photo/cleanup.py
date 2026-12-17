"""Timed deletion of uploaded files and temporary job directories."""
from pathlib import Path
import shutil
import threading
from typing import Iterable, List, Union


def delete_path(path: Union[str, Path]) -> bool:
    """Delete a file or directory tree if it exists."""
    target = Path(path)
    if target.is_dir():
        shutil.rmtree(target, ignore_errors=True)
        return True
    try:
        target.unlink()
        return True
    except FileNotFoundError:
        return False


def delete_paths(paths: Iterable[Union[str, Path]]) -> int:
    """Delete multiple files/directories and return removed count."""
    return sum(1 for path in paths if delete_path(path))


class CleanupScheduler:
    """Manages timed deletion of uploads and temporary artifacts."""

    def __init__(self, default_delay_seconds: float = 60.0) -> None:
        self.default_delay_seconds = max(0.0, default_delay_seconds)
        self._lock = threading.Lock()
        self._timers: List[threading.Timer] = []

    def schedule_delete(
        self,
        paths: Union[str, Path, Iterable[Union[str, Path]]],
        delay_seconds: float | None = None,
    ) -> None:
        """Schedule deletion of one or more paths after ``delay_seconds``."""
        targets = [Path(paths)] if isinstance(paths, (str, Path)) else [Path(p) for p in paths]
        delay = self.default_delay_seconds if delay_seconds is None else max(0.0, delay_seconds)
        if delay == 0.0:
            delete_paths(targets)
            return

        def _run() -> None:
            delete_paths(targets)
            with self._lock:
                self._timers = [t for t in self._timers if t.is_alive()]

        timer = threading.Timer(delay, _run)
        timer.daemon = True
        with self._lock:
            self._timers.append(timer)
        timer.start()

    def active_timer_count(self) -> int:
        with self._lock:
            self._timers = [t for t in self._timers if t.is_alive()]
            return len(self._timers)

    def cancel_all(self) -> None:
        with self._lock:
            for timer in self._timers:
                timer.cancel()
            self._timers.clear()

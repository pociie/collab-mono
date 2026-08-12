/** Fixed fixture-only Python contract for POSIX operations Node cannot express with dir_fd. */
export const FIXTURE_POSIX_DIR_FD_HELPER_SOURCE = String.raw`
import json
import ctypes
import os
import platform
import secrets
import stat
import sys

def valid_name(value):
    return isinstance(value, str) and value not in ("", ".", "..") and "/" not in value and "\x00" not in value

def require_name(request, key):
    value = request.get(key)
    if not valid_name(value):
        raise ValueError(f"invalid_{key}")
    return value

def require_identity(request, key, entry):
    expected = request.get(key)
    if not isinstance(expected, dict):
        raise ValueError(f"invalid_{key}")
    if str(entry.st_dev) != expected.get("device") or str(entry.st_ino) != expected.get("inode"):
        raise ValueError(f"mismatched_{key}")

def matches_identity(expected, entry):
    return isinstance(expected, dict) and str(entry.st_dev) == expected.get("device") and str(entry.st_ino) == expected.get("inode")

def atomic_exchange(left_fd, left_name, right_fd, right_name):
    libc = ctypes.CDLL(None, use_errno=True)
    left = os.fsencode(left_name)
    right = os.fsencode(right_name)
    if sys.platform == "darwin":
        operation = getattr(libc, "renameatx_np", None)
        if operation is None:
            raise OSError("atomic_exchange_unsupported")
        operation.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
        result = operation(left_fd, left, right_fd, right, 0x00000002)
    elif sys.platform.startswith("linux"):
        operation = getattr(libc, "renameat2", None)
        if operation is not None:
            operation.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
            result = operation(left_fd, left, right_fd, right, 0x00000002)
        else:
            numbers = {"x86_64": 316, "aarch64": 276}
            number = numbers.get(platform.machine().lower())
            if number is None:
                raise OSError("atomic_exchange_unsupported")
            result = libc.syscall(number, left_fd, left, right_fd, right, 0x00000002)
    else:
        raise OSError("atomic_exchange_unsupported")
    if result != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))

def atomic_move_noreplace(source_fd, source_name, destination_fd, destination_name):
    libc = ctypes.CDLL(None, use_errno=True)
    source = os.fsencode(source_name)
    destination = os.fsencode(destination_name)
    if sys.platform == "darwin":
        operation = getattr(libc, "renameatx_np", None)
        if operation is None:
            raise OSError("atomic_noreplace_unsupported")
        operation.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
        result = operation(source_fd, source, destination_fd, destination, 0x00000004)
    elif sys.platform.startswith("linux"):
        operation = getattr(libc, "renameat2", None)
        if operation is not None:
            operation.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
            result = operation(source_fd, source, destination_fd, destination, 0x00000001)
        else:
            numbers = {"x86_64": 316, "aarch64": 276}
            number = numbers.get(platform.machine().lower())
            if number is None:
                raise OSError("atomic_noreplace_unsupported")
            result = libc.syscall(number, source_fd, source, destination_fd, destination, 0x00000001)
    else:
        raise OSError("atomic_noreplace_unsupported")
    if result != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))

def remove_tree(parent_fd, name):
    child_fd = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent_fd)
    try:
        for entry in os.listdir(child_fd):
            if not valid_name(entry):
                raise ValueError("invalid_child_name")
            entry_stat = os.stat(entry, dir_fd=child_fd, follow_symlinks=False)
            if stat.S_ISDIR(entry_stat.st_mode):
                remove_tree(child_fd, entry)
            else:
                os.unlink(entry, dir_fd=child_fd)
    finally:
        os.close(child_fd)
    os.rmdir(name, dir_fd=parent_fd)

def identity(entry):
    kind = "file" if stat.S_ISREG(entry.st_mode) else "directory" if stat.S_ISDIR(entry.st_mode) else "symlink" if stat.S_ISLNK(entry.st_mode) else "other"
    return {"device": str(entry.st_dev), "inode": str(entry.st_ino), "links": str(entry.st_nlink), "size": str(entry.st_size), "kind": kind}

def inspect(parent_fd, names):
    result = {}
    for name in names:
        if not valid_name(name):
            raise ValueError("invalid_inspection_name")
        try:
            result[name] = identity(os.stat(name, dir_fd=parent_fd, follow_symlinks=False))
        except FileNotFoundError:
            result[name] = None
    return {"parent": identity(os.fstat(parent_fd)), "entries": result}

def handle(request):
    parent_fd = int(request["parentFd"])
    action = request.get("action")
    if action == "create_stage":
        prefix = require_name(request, "prefix")
        database_name = require_name(request, "databaseName")
        for _ in range(32):
            stage_name = f"{prefix}{secrets.token_hex(16)}"
            try:
                os.mkdir(stage_name, mode=0o700, dir_fd=parent_fd)
                break
            except FileExistsError:
                continue
        else:
            raise FileExistsError("stage_name_exhausted")
        database_fd = None
        try:
            stage_fd = os.open(stage_name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent_fd)
            try:
                database_fd = os.open(database_name, os.O_CREAT | os.O_EXCL | os.O_RDWR | os.O_NOFOLLOW, 0o600, dir_fd=stage_fd)
            finally:
                os.close(stage_fd)
            database_identity = identity(os.fstat(database_fd))
            os.close(database_fd)
            database_fd = None
            return {"stageName": stage_name, "stage": identity(os.stat(stage_name, dir_fd=parent_fd, follow_symlinks=False)), "database": database_identity}
        except BaseException:
            if database_fd is not None:
                os.close(database_fd)
            try:
                remove_tree(parent_fd, stage_name)
            except BaseException:
                pass
            raise
    if action == "publish":
        stage_name = require_name(request, "stageName")
        database_name = require_name(request, "databaseName")
        stage_fd = os.open(stage_name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent_fd)
        displaced_receipt = None
        try:
            require_identity(request, "stageIdentity", os.fstat(stage_fd))
            database_entry = os.stat(database_name, dir_fd=stage_fd, follow_symlinks=False)
            require_identity(request, "databaseIdentity", database_entry)
            if not stat.S_ISREG(database_entry.st_mode) or database_entry.st_nlink != 1:
                raise ValueError("invalid_database_identity")
            test_swap_name = request.get("testSwapName")
            if test_swap_name is not None:
                if not valid_name(test_swap_name):
                    raise ValueError("invalid_test_swap_name")
                atomic_exchange(parent_fd, test_swap_name, parent_fd, database_name)
            atomic_exchange(stage_fd, database_name, parent_fd, database_name)
            displaced = os.stat(database_name, dir_fd=stage_fd, follow_symlinks=False)
            target = os.stat(database_name, dir_fd=parent_fd, follow_symlinks=False)
            if not matches_identity(request.get("destinationIdentity"), displaced) or not matches_identity(request.get("databaseIdentity"), target):
                try:
                    atomic_exchange(stage_fd, database_name, parent_fd, database_name)
                    restored_stage = os.stat(database_name, dir_fd=stage_fd, follow_symlinks=False)
                    restored_target = os.stat(database_name, dir_fd=parent_fd, follow_symlinks=False)
                    restored = matches_identity(identity(target), restored_stage) and matches_identity(identity(displaced), restored_target)
                except BaseException:
                    restored = False
                if restored:
                    os.fsync(parent_fd)
                    return {"published": False, "restored": True, "parent": identity(os.fstat(parent_fd)), "stageDatabase": identity(restored_stage), "destination": identity(restored_target)}
                return {"published": False, "restored": False, "uncertain": True}
            displaced_receipt = identity(displaced)
        finally:
            os.close(stage_fd)
        os.fsync(parent_fd)
        return {"published": True, "parent": identity(os.fstat(parent_fd)), "database": identity(os.stat(database_name, dir_fd=parent_fd, follow_symlinks=False)), "displaced": displaced_receipt}
    if action == "cleanup":
        stage_name = require_name(request, "stageName")
        database_name = require_name(request, "databaseName")
        test_swap_name = request.get("cleanupTestSwapName")
        if test_swap_name is not None:
            if not valid_name(test_swap_name):
                raise ValueError("invalid_cleanup_test_swap_name")
            atomic_exchange(parent_fd, test_swap_name, parent_fd, stage_name)
        for _ in range(32):
            quarantine_name = f".fixture-cleanup-quarantine-{secrets.token_hex(16)}"
            try:
                atomic_move_noreplace(parent_fd, stage_name, parent_fd, quarantine_name)
                break
            except FileExistsError:
                continue
        else:
            raise FileExistsError("cleanup_quarantine_name_exhausted")
        quarantine_fd = None
        try:
            quarantine_fd = os.open(quarantine_name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent_fd)
            quarantine_entry = os.fstat(quarantine_fd)
            entries = os.listdir(quarantine_fd)
            database_entry = os.stat(database_name, dir_fd=quarantine_fd, follow_symlinks=False) if entries == [database_name] else None
            valid = matches_identity(request.get("stageIdentity"), quarantine_entry) and database_entry is not None and matches_identity(request.get("databaseIdentity"), database_entry) and stat.S_ISREG(database_entry.st_mode) and database_entry.st_nlink == 1
            if not valid:
                os.close(quarantine_fd)
                quarantine_fd = None
                try:
                    atomic_move_noreplace(parent_fd, quarantine_name, parent_fd, stage_name)
                    restored = matches_identity(identity(quarantine_entry), os.stat(stage_name, dir_fd=parent_fd, follow_symlinks=False))
                except BaseException:
                    restored = False
                if restored:
                    os.fsync(parent_fd)
                    return {"removed": False, "restored": True, "stage": identity(os.stat(stage_name, dir_fd=parent_fd, follow_symlinks=False))}
                return {"removed": False, "restored": False, "uncertain": True, "quarantineName": quarantine_name}
            database_fd = os.open(database_name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=quarantine_fd)
            try:
                require_identity(request, "databaseIdentity", os.fstat(database_fd))
                os.unlink(database_name, dir_fd=quarantine_fd)
                if os.fstat(database_fd).st_nlink != 0:
                    return {"removed": False, "restored": False, "uncertain": True, "quarantineName": quarantine_name}
            finally:
                os.close(database_fd)
            if os.listdir(quarantine_fd):
                return {"removed": False, "restored": False, "uncertain": True, "quarantineName": quarantine_name}
            require_identity(request, "stageIdentity", os.fstat(quarantine_fd))
            os.rmdir(quarantine_name, dir_fd=parent_fd)
            os.close(quarantine_fd)
            quarantine_fd = None
            os.fsync(parent_fd)
            return {"removed": True}
        finally:
            if quarantine_fd is not None:
                os.close(quarantine_fd)
    if action == "inspect":
        names = request.get("names")
        if not isinstance(names, list):
            raise ValueError("invalid_names")
        return inspect(parent_fd, names)
    raise ValueError("unsupported_action")

def main():
    try:
        for line in sys.stdin:
            try:
                request = json.loads(line)
                response = {"ok": True, "result": handle(request)}
            except BaseException as error:
                response = {"ok": False, "error": type(error).__name__, "message": str(error)}
            sys.stdout.write(json.dumps(response, separators=(",", ":")) + "\n")
            sys.stdout.flush()
    finally:
        os.close(3)

if __name__ == "__main__":
    main()
`;

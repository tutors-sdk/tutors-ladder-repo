/**
 * A zip archive that is the same bytes every time it is made from the same files.
 *
 * An ordinary zip tool records each file's modification time and the order the disk lists
 * files in, so two archives of one site differ, and a checksum proves nothing about what was
 * built. Here the entries are sorted by name, every entry carries the same date (1980-01-01,
 * the earliest a zip can hold), and nothing about the machine (owner, permissions, operating
 * system) goes in. Same files in, same bytes out.
 *
 * Node's standard library has the two hard parts, DEFLATE and CRC-32, in `node:zlib`; the rest
 * is the zip format's three record types (APPNOTE.TXT, sections 4.3.7, 4.3.12 and 4.3.16).
 * No zip64, so an archive holds under 65,535 files and 4 GiB, far more than a course site.
 */
import { crc32, deflateRawSync } from "node:zlib";

export interface ZipEntry {
  /** The path inside the archive, with forward slashes. */
  name: string;
  data: Buffer;
}

/** 1980-01-01 00:00:00 in MS-DOS form: the date is (year - 1980) << 9 | month << 5 | day. */
const DOS_TIME = 0;
const DOS_DATE = (1 << 5) | 1;
/** Bit 11: the names are UTF-8. */
const UTF8 = 0x0800;
const DEFLATE = 8;
/** Version 2.0 of the format: DEFLATE, folders. */
const VERSION = 20;

/** The archive of `entries`, sorted by name so the order on disk does not matter. */
export function zip(entries: readonly ZipEntry[]): Buffer {
  const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  if (sorted.length > 0xffff) throw new Error(`a zip without zip64 holds at most 65535 files, not ${sorted.length}`);

  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;

  for (const entry of sorted) {
    const name = Buffer.from(entry.name, "utf8");
    const compressed = deflateRawSync(entry.data, { level: 9 });
    const crc = crc32(entry.data);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(VERSION, 4);
    header.writeUInt16LE(UTF8, 6);
    header.writeUInt16LE(DEFLATE, 8);
    header.writeUInt16LE(DOS_TIME, 10);
    header.writeUInt16LE(DOS_DATE, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(entry.data.length, 22);
    header.writeUInt16LE(name.length, 26);
    header.writeUInt16LE(0, 28);
    local.push(header, name, compressed);

    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50, 0);
    record.writeUInt16LE(VERSION, 4);
    record.writeUInt16LE(VERSION, 6);
    record.writeUInt16LE(UTF8, 8);
    record.writeUInt16LE(DEFLATE, 10);
    record.writeUInt16LE(DOS_TIME, 12);
    record.writeUInt16LE(DOS_DATE, 14);
    record.writeUInt32LE(crc, 16);
    record.writeUInt32LE(compressed.length, 20);
    record.writeUInt32LE(entry.data.length, 24);
    record.writeUInt16LE(name.length, 28);
    // Extra field, comment, disk number, internal and external attributes: all zero.
    record.writeUInt32LE(offset, 42);
    central.push(record, name);

    offset += header.length + name.length + compressed.length;
    if (offset > 0xffffffff) throw new Error("a zip without zip64 holds at most 4 GiB");
  }

  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(sorted.length, 8);
  end.writeUInt16LE(sorted.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...local, directory, end]);
}

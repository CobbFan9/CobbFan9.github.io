import type { LocVersion } from "./context";

import decodeBrotli from "../common/brotli/wrapper";

export async function Load(ver1: LocVersion, ver2: LocVersion): Promise<LocDiff> {
    const file1 = await DownloadLocFile(ver1.url);
    const file2 = await DownloadLocFile(ver2.url);

    return diffLocFiles(file1, file2);
}

export type DiffFilter = "new" | "changed" | "deleted" | "versioned";

export type LocFile = {
    version: string;
    data: Record<string, string>;
};

export type LocDiff = {
    inFile1Not2: Record<string, string>;
    inFile2Not1: Record<string, string>;
    inBothButDiff: Record<string, LocChanged>;
    inVersionedButDiff: Record<string, LocChanged>;
};

export type LocChanged = {
    file1: string;
    file2: string;
};

export async function DownloadLocFile(url: string): Promise<LocFile> {
    const resp = await fetch(url);

    if (!resp.ok) {
        throw new Error(`HTTP error! status: ${resp.status}`);
    }

    if (url.includes(".json.br")) {
        const arrayBuffer = await resp.arrayBuffer();
        const toMarshal = decodeBrotli(arrayBuffer);
        return JSON.parse(toMarshal) as LocFile;
    } else {
        return (await resp.json()) as LocFile;
    }
}

function diffLocFiles(file1: LocFile, file2: LocFile): LocDiff {
    const start = performance.now();

    const inFile1Not2: Record<string, string> = {};
    const inFile2Not1: Record<string, string> = {};
    const inBothButDiff: Record<string, LocChanged> = {};

    const data1 = file1.data; // Newer
    const data2 = file2.data; // Older

    const oldLookup = new Map(Object.keys(data2).map((key) => [key.toLowerCase(), key]));

    const newLookup = new Map(Object.keys(data1).map((key) => [key.toLowerCase(), key]));

    // Check newer bundle.
    for (const key of Object.keys(data1)) {
        const oldKey = oldLookup.get(key.toLowerCase());

        if (oldKey === undefined) {
            inFile1Not2[key] = data1[key];
        } else if (data1[key] !== data2[oldKey]) {
            inBothButDiff[key] = {
                file1: data1[key],
                file2: data2[oldKey],
            };
        }
    }

    // Check older bundle for deleted keys.
    for (const key of Object.keys(data2)) {
        if (!newLookup.has(key.toLowerCase())) {
            inFile2Not1[key] = data2[key];
        }
    }

    const inVersionedButDiff = findVersionedDifferences(data2, data1);

    // Remove versioned differences from regular Changed.
    for (const key of Object.keys(inVersionedButDiff)) {
        delete inBothButDiff[key];
    }

    const end = performance.now();
    console.log(`Diff took ${(end - start).toFixed(3)} ms`);

    return {
        inFile1Not2,
        inFile2Not1,
        inBothButDiff,
        inVersionedButDiff,
    };
}

function findVersionedDifferences(
    oldData: Record<string, string>,
    newData: Record<string, string>,
): Record<string, LocChanged> {
    const differences: Record<string, LocChanged> = {};
    const oldLookup = new Map<string, string>();
    for (const key of Object.keys(oldData)) {
        if (/_V\d+$/i.test(key)) {
            oldLookup.set(key.toLowerCase(), key);
        }
    }

    for (const newKey of Object.keys(newData)) {
        if (!/_V\d+$/i.test(newKey)) continue;

        const oldKey = oldLookup.get(newKey.toLowerCase());
        if (!oldKey) continue;

        if (oldData[oldKey] !== newData[newKey]) {
            differences[newKey] = {
                file1: newData[newKey],
                file2: oldData[oldKey],
            };
        }
    }

    return differences;
}

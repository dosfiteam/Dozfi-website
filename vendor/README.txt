xlsx-0.20.3.full.min.js — SheetJS Community Edition 0.20.3 (spreadsheet reader used by Dozfi's import screens).

Why this file is here: 0.18.5 (the last version on cdnjs/npm "xlsx") has two published problems:
  CVE-2023-30533 (prototype pollution when reading a crafted file), fixed in 0.19.3;
  CVE-2024-22363 (regular-expression denial of service), fixed in 0.20.2.
0.20.3 has both fixes. Serving it from Dozfi's own site, with an integrity hash in dashboard.html, means the
browser refuses the file if a single byte differs.

Where it came from: the official release tarball https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz, as
republished unchanged (only README.md and package.json name/repository changed) by the npm package
@e965/xlsx@0.20.3. That npm release carries a signed SLSA provenance attestation whose subject digest
(sha512 ef4dd137…) matches the downloaded tarball. File: package/dist/xlsx.full.min.js.

sha256 cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41

# MAPLE — Canada | V3

**MRFP Automated Processing Logging Extraction — Canada (Segregated/Insurance Funds)**

MAPLE is a local, browser-based application for extracting structured financial data from supported Canadian segregated-fund disclosures. It combines issuer-specific document recognition, fund and class segmentation, financial-table interpretation, source evidence and structured exports.

## Getting started

1. Extract the complete ZIP. Keep `index.html` and the `Admin File` folder together.
2. Open `index.html` in a current desktop browser (Chrome or Edge recommended). No installation, external server, paid API or internet connection is required for supported native-text PDFs.
3. Choose or drop up to **10 PDFs** into the upload queue, then select **Extract selected PDFs**. Files are processed sequentially; a consolidated document remains one saved PDF record containing its fund groups and classes.
4. Review the grouped Extraction Results. Expand fund groups, use the fund selector and search, and navigate through the pages of results. Use **Search** to inspect source evidence in the PDF and **Edit** to correct a value when needed.
5. Use **Filter using Text** or **Upload Excel Filter** to match an allocation list, including fund names and Lipper IDs where applicable. Supported list formats: XLSX, XLSM, XLS and CSV; macros are not executed.
6. Choose **Download Data** for Excel/CSV output or **Download LCORE Loader File** for the applicable loader export. Review the selected data scope and resolve ambiguous mappings before downloading.
7. Use **History** to reopen saved documents, **Reports** for summaries, and **Settings** for storage preferences and backups. Re-scan compares the saved and proposed extraction before replacement; replacement resets prior manual corrections and verification status.

## Supported providers

The embedded extraction engine includes seven issuer adapters for supported document layouts:

- CI Investments
- Empire Life
- Canada Life
- BMO Life Assurance Company
- ivari
- Sun Life Assurance Company of Canada (including supported SunWise, Clarica and GIF layouts)
- Industrial Alliance (including supported iA and IA Clarington layouts)

Supported layouts may vary by issuer, product and reporting period. Recognition of an issuer does not guarantee support for every disclosure it publishes. In the supported CI, BMO and native-text Sun Life GIF layouts that lack a numerical TER disclosure, TER remains blank. The ivari TER and FER routes are provisional pending source-document confirmation.

## Financial data and evidence

- **MER — Management Expense Ratio:** extracted from the applicable disclosed financial cell; estimated status is retained when recognized by the applicable layout.
- **PTR — Portfolio Turnover Rate:** assigned according to the disclosed fund/class scope.
- **TER — Trading Expense Ratio:** extracted only from a verified, explicitly defined TER column and directly disclosed numerical cell. The same disclosed value can apply to multiple guarantee levels when the table expressly indicates shared scope. Fund Expense Ratio, guarantee fees and other costs are not substitutes. Printed dashes retain source evidence where available; they are not converted to zero.
- **FER — Fund Expense Ratio:** prefer a verified disclosed value; otherwise calculate MER + TER only from valid components for the same row. Retain basis and estimate status separately.
- Missing or unavailable numeric values remain blank/`null`; an explicitly reported zero remains zero.
- Extracted records retain fund, class/series, reporting period and available source-page/cell evidence. Review extraction warnings and source highlights before approving results.

## Modular architecture

| Component | Purpose |
| --- | --- |
| `index.html` | Application entry point and user interface |
| `Assets/`, `css/` | Local images and visual styling |
| `js/core/` | Shared document indexing, fund segmentation, registry, financial validation and evidence logic |
| `js/fmc/` | Seven independent issuer adapters, maintained as separate source modules |
| `dev-tools/fmc-manifest.json` | Registry of issuer source modules included in the build |
| `dev-tools/build.cjs` | Rebuilds the browser engine and evidence locator from the maintained source modules |
| `js/engine.js` | Generated browser extraction engine, containing the shared core and seven issuer adapters |
| `js/pdf-reader.js`, `vendor/pdfjs/` | Local PDF text/geometry reading and rendering support |
| `js/evidence-locator.js`, `js/evidence-viewer.js` | Source evidence navigation and highlights |
| `js/filtering.js`, `js/filter-excel.js` | Allocation-list import and matching |
| `js/excel-export.js`, `js/lcore-export.js` | Structured data and loader exports |
| `js/storage.js` | Browser-local IndexedDB and temporary-memory fallback |
| `js/app.js` | Queue, results, review, navigation and application workflows |

All paths in the table other than `index.html` are relative to `Admin File`. Technology: HTML5, CSS, JavaScript, PDF.js and IndexedDB. The generated extraction engine and evidence locator are included, so the application opens directly without a build step. The modular sources are retained for maintainability.

### Maintaining the extraction engine

Issuer-specific changes belong in `js/fmc/`; shared changes belong in `js/core/`. From the `Admin File` directory, run `node dev-tools/build.cjs` after approved source changes to regenerate `js/engine.js` and `js/evidence-locator.js`. Node.js is needed only for rebuilding, not for normal browser operation. Do not edit the generated bundle directly.

## FER preference, financial data and exports

In Settings → Extraction Results, select **Show** or **Hide** for FER. Hide is the default. The preference is stored locally and controls grouped and filtered results and financial Excel, CSV and LCORE exports. FER is processed and retained even when hidden. Showing or hiding FER does not re-scan PDFs or delete stored values.

FER uses four basis labels: **Document** for verified numerical disclosure, **Calculated** for MER + TER when both components are valid and no applicable numerical FER is disclosed, **Missing** for an applicable unavailable FER field with no valid fallback, and **Blank** for no applicable disclosure or valid fallback. An ambiguous disclosure is flagged rather than silently replaced by a calculation. A published FER takes precedence, even when rounding causes a difference from the sum. Missing values are never treated as zero. A calculated FER has no independent PDF cell; its provenance is the component MER and TER evidence. Review discrepancy warnings and estimate indicators. Manual edits to MER or TER recalculate derived FER but do not overwrite disclosed FER.

The two Excel worksheets and financial CSVs place **Estimate** immediately after MER. Its only nonempty value is `Yes`, for a confirmed estimated MER; numerical metrics remain numeric and missing values remain empty. When FER is shown, **FER | Basis** follows TER. The detailed worksheet also includes FER Page for direct source evidence. When hidden, FER-related export columns are omitted. Coverage-only Reports CSV retains its existing schema.

The LCORE export contains six columns with FER hidden: `Lipper ID | MER | Estimate | TER | PTR | MRFP Date (MM/DD/YYYY)`. With FER shown it contains seven: `Lipper ID | MER | Estimate | TER | FER | PTR | MRFP Date (MM/DD/YYYY)`. Basis is not included in LCORE. Confirm the receiving system accepts the selected schema and expects Trading Expense Ratio before uploading; actual ingestion is not performed by MAPLE.

## Metric definition and saved records

TER exclusively means Trading Expense Ratio. Existing saved records and imported backups with an incompatible or unspecified TER definition are migrated locally: incompatible TER values, corrections and evidence are archived in `legacyTERAudit`; incompatible FER is archived in `legacyFERAudit` if applicable. Active obsolete metric data is cleared and the document requires renewed review. MER and PTR are retained.

Old V2 documents lacking FER metadata are pending review rather than classified as Blank. Export a results backup before upgrading, then use Re-scan PDF and review the comparison before replacing saved results. Re-upload the original PDF if it is no longer stored. Re-scan replacement resets manual corrections and verification as before. Newly processed V3 documents do not require re-scan merely to switch FER visibility.

## Operational considerations

- Native-text PDFs are the supported offline extraction path. An optional OCR hook exists, but its engine and language assets are not included; image-only/scanned PDFs may not be supported.
- Unsupported or ambiguous layouts may yield warnings or no results. Do not assume every PDF or class is supported; check the original disclosure before using financial values downstream.
- Saved results and PDF copies are local to the browser. Storage availability, quota and local-file permissions depend on browser and organizational policy. Temporary-memory mode is not persistent. Keep the original PDFs and export regular results backups; those backups do not include PDF binaries.
- Back up existing results before moving the application or changing its folder location. Existing browser storage may not follow the application to a new path.
- Do not separate `index.html` from `Admin File` or rename internal paths. For approved changes to extraction rules, update the included source modules and regenerate the runtime bundle as described above.

## Third-party component

PDF.js 3.11 — Copyright 2023 Mozilla Foundation, licensed under the Apache License, Version 2.0. The original license notices are retained in the bundled PDF.js and worker files. License: https://www.apache.org/licenses/LICENSE-2.0 .

<details>
<summary>Apache License 2.0</summary>

```text

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

```

</details>

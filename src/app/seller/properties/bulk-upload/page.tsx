"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { parseCsv } from "@/lib/csvParse";

type FieldKey =
  | "addressLine1"
  | "addressLine2"
  | "city"
  | "state"
  | "zip"
  | "county"
  | "propertyType"
  | "condition"
  | "bedrooms"
  | "bathrooms"
  | "squareFeet"
  | "yearBuilt"
  | "lotSizeSqft"
  | "stories"
  | "garageSpaces"
  | "hasPool"
  | "hasHoa"
  | "hoaFeeMonthly"
  | "zillowEstimate"
  | "occupancy"
  | "reasonForSelling"
  | "timelineToSell"
  | "askingPrice";

type FieldConfig = {
  key: FieldKey;
  label: string;
  required?: boolean;
  hint?: string;
  group: "Property Address" | "Property Details" | "Value & Sale Info (optional)";
  synonyms: string[];
};

const FIELDS: FieldConfig[] = [
  { key: "addressLine1", label: "Street Address", required: true, group: "Property Address", synonyms: ["address", "street address", "addressline1", "address 1", "street"] },
  { key: "addressLine2", label: "Unit / Apt", group: "Property Address", synonyms: ["unit", "apt", "addressline2", "address 2"] },
  { key: "city", label: "City", required: true, group: "Property Address", synonyms: ["city"] },
  { key: "state", label: "State", required: true, hint: "2-letter code, e.g. FL", group: "Property Address", synonyms: ["state", "st"] },
  { key: "zip", label: "ZIP", required: true, group: "Property Address", synonyms: ["zip", "zip code", "postal code"] },
  { key: "county", label: "County", group: "Property Address", synonyms: ["county"] },
  {
    key: "propertyType",
    label: "Property Type",
    required: true,
    hint: "e.g. Single Family, Condo, Townhome, Multi-Family, Land, Mobile Home",
    group: "Property Details",
    synonyms: ["property type", "type"],
  },
  {
    key: "condition",
    label: "Condition",
    required: true,
    hint: "e.g. Move-in Ready, Light Cosmetic, Needs Moderate Work, Needs Full Rehab",
    group: "Property Details",
    synonyms: ["condition"],
  },
  { key: "bedrooms", label: "Bedrooms", required: true, group: "Property Details", synonyms: ["bedrooms", "beds", "bed"] },
  { key: "bathrooms", label: "Bathrooms", required: true, group: "Property Details", synonyms: ["bathrooms", "baths", "bath"] },
  { key: "squareFeet", label: "Square Feet", required: true, group: "Property Details", synonyms: ["square feet", "sqft", "sq ft", "squarefeet"] },
  { key: "yearBuilt", label: "Year Built", group: "Property Details", synonyms: ["year built", "yearbuilt"] },
  { key: "lotSizeSqft", label: "Lot Size (sqft)", group: "Property Details", synonyms: ["lot size", "lot sqft", "lot size sqft"] },
  { key: "stories", label: "Stories", group: "Property Details", synonyms: ["stories", "floors"] },
  { key: "garageSpaces", label: "Garage Spaces", group: "Property Details", synonyms: ["garage spaces", "garage"] },
  { key: "hasPool", label: "Has Pool", hint: "yes/no", group: "Property Details", synonyms: ["pool", "has pool"] },
  { key: "hasHoa", label: "Has HOA", hint: "yes/no", group: "Property Details", synonyms: ["hoa", "has hoa"] },
  { key: "hoaFeeMonthly", label: "HOA Fee (monthly)", group: "Property Details", synonyms: ["hoa fee", "hoa fee monthly", "monthly hoa"] },
  {
    key: "zillowEstimate",
    label: "Estimated Market Value",
    required: true,
    hint: "Your own estimate (e.g. Zillow Zestimate)",
    group: "Value & Sale Info (optional)",
    synonyms: ["zillow estimate", "zestimate", "estimated value", "market value", "value"],
  },
  { key: "askingPrice", label: "Asking Price", group: "Value & Sale Info (optional)", synonyms: ["asking price", "price"] },
  { key: "occupancy", label: "Occupancy", hint: "e.g. Vacant, Owner-occupied, Tenant-occupied", group: "Value & Sale Info (optional)", synonyms: ["occupancy"] },
  { key: "reasonForSelling", label: "Reason for Selling", group: "Value & Sale Info (optional)", synonyms: ["reason for selling", "reason"] },
  { key: "timelineToSell", label: "Timeline to Sell", group: "Value & Sale Info (optional)", synonyms: ["timeline", "timeline to sell"] },
];

type Step = "upload" | "map" | "review" | "done";

type ImportRowResult = {
  row: number;
  address: string;
  status: "created" | "error";
  message: string;
  propertyId?: string;
};

function guessMapping(headers: string[]): Partial<Record<FieldKey, string>> {
  const mapping: Partial<Record<FieldKey, string>> = {};
  const used = new Set<string>();
  for (const field of FIELDS) {
    const match = headers.find(
      (h) => !used.has(h) && field.synonyms.some((syn) => h.trim().toLowerCase() === syn)
    );
    if (match) {
      mapping[field.key] = match;
      used.add(match);
    }
  }
  return mapping;
}

export default function BulkPropertyUploadPage() {
  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [dataRows, setDataRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Partial<Record<FieldKey, string>>>({});
  const [mappedRows, setMappedRows] = useState<Record<string, string>[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<{ created: number; errors: number } | null>(null);
  const [results, setResults] = useState<ImportRowResult[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function resetAll() {
    setStep("upload");
    setFileName("");
    setHeaders([]);
    setDataRows([]);
    setMapping({});
    setMappedRows([]);
    setSummary(null);
    setResults(null);
    setFileError(null);
    setSubmitError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleFile(file: File) {
    setFileError(null);
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv" && file.type !== "") {
      setFileError("That doesn't look like a CSV file. Please upload a .csv file.");
      return;
    }
    const text = await file.text();
    const { headers: parsedHeaders, rows } = parseCsv(text);
    if (parsedHeaders.length === 0 || rows.length === 0) {
      setFileError("Couldn't find any data rows in that file. Make sure it's a CSV with a header row.");
      return;
    }
    setFileName(file.name);
    setHeaders(parsedHeaders);
    setDataRows(rows);
    setMapping(guessMapping(parsedHeaders));
    setStep("map");
  }

  function buildMappedRows(): Record<string, string>[] {
    const indexByHeader = new Map(headers.map((h, i) => [h, i]));
    return dataRows.map((row) => {
      const obj: Record<string, string> = {};
      for (const field of FIELDS) {
        const header = mapping[field.key];
        if (!header) continue;
        const idx = indexByHeader.get(header);
        obj[field.key] = idx !== undefined ? (row[idx] ?? "").trim() : "";
      }
      return obj;
    });
  }

  function goToReview() {
    setMappedRows(buildMappedRows());
    setStep("review");
  }

  async function submitImport() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/properties/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: mappedRows }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error ?? "Upload failed");
        return;
      }
      setSummary(json.summary);
      setResults(json.results);
      setStep("done");
    } catch {
      setSubmitError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function downloadResultsCsv() {
    if (!results) return;
    const header = ["Row", "Address", "Status", "Message"];
    const lines = [header, ...results.map((r) => [String(r.row), r.address, r.status, r.message])];
    const csv = lines
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "property-upload-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const canContinueFromMap = Boolean(
    mapping.addressLine1 && mapping.city && mapping.state && mapping.zip &&
    mapping.propertyType && mapping.condition && mapping.bedrooms && mapping.bathrooms &&
    mapping.squareFeet && mapping.zillowEstimate
  );

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink-900">Bulk Upload Properties</h1>
        <Link href="/seller/properties" className="text-sm font-semibold text-brand-600 hover:underline">
          ← Back to My Properties
        </Link>
      </div>
      <p className="mt-1 text-sm text-ink-500">
        Upload a CSV of properties, map the columns, and submit them all for review in one go.
      </p>

      <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-ink-400">
        {(["upload", "map", "review", "done"] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                step === s ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-400"
              }`}
            >
              {i + 1}
            </span>
            <span className={step === s ? "text-ink-900" : ""}>
              {s === "upload" ? "Upload" : s === "map" ? "Map Columns" : s === "review" ? "Review" : "Done"}
            </span>
            {i < 3 && <span className="mx-1 text-ink-300">→</span>}
          </div>
        ))}
      </div>

      {step === "upload" && (
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.currentTarget.contains(e.relatedTarget as Node)) return;
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className={`mt-8 rounded-2xl border-2 border-dashed p-12 text-center transition-colors ${
            isDragging ? "border-brand-500 bg-brand-50" : "border-ink-200 bg-white"
          }`}
        >
          <p className="text-sm font-semibold text-ink-700">Drop a CSV file here, or choose one to upload</p>
          <p className="mt-1 text-xs text-ink-400">
            First row should be column headers. We&apos;ll let you map each column to a property field next.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="mt-5 block w-full text-sm text-ink-600 file:mr-4 file:rounded-lg file:border-0 file:bg-brand-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-700"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          {fileError && <p className="mt-3 text-sm text-red-600">{fileError}</p>}
        </div>
      )}

      {step === "map" && (
        <div className="mt-8">
          <p className="text-sm text-ink-500">
            <span className="font-semibold text-ink-900">{fileName}</span> · {dataRows.length} row
            {dataRows.length === 1 ? "" : "s"} detected
          </p>

          {(["Property Address", "Property Details", "Value & Sale Info (optional)"] as const).map((group) => (
            <div key={group} className="mt-6 rounded-2xl border border-ink-100 bg-white p-6">
              <h2 className="font-bold text-ink-900">{group}</h2>
              <div className="mt-4 space-y-3">
                {FIELDS.filter((f) => f.group === group).map((field) => {
                  const selected = mapping[field.key] ?? "";
                  const previewIdx = selected ? headers.indexOf(selected) : -1;
                  const previewValue = previewIdx >= 0 ? dataRows[0]?.[previewIdx] : undefined;
                  return (
                    <div key={field.key} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[180px_1fr_1fr]">
                      <label className="text-sm font-medium text-ink-700">
                        {field.label}
                        {field.required && <span className="text-red-500"> *</span>}
                      </label>
                      <select
                        value={selected}
                        onChange={(e) =>
                          setMapping((m) => ({ ...m, [field.key]: e.target.value || undefined }))
                        }
                        className="rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                      >
                        <option value="">— Not mapped —</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <span className="truncate text-xs text-ink-400">
                        {field.hint ?? (previewValue ? `e.g. "${previewValue}"` : "")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {!canContinueFromMap && (
            <p className="mt-4 text-sm text-red-600">
              Map address, city, state, ZIP, property type, condition, bedrooms, bathrooms, square feet, and
              estimated value before continuing.
            </p>
          )}

          <div className="mt-6 flex gap-3">
            <button
              onClick={resetAll}
              className="rounded-xl border border-ink-200 px-5 py-3 text-sm font-semibold text-ink-700 hover:bg-ink-50"
            >
              Start Over
            </button>
            <button
              onClick={goToReview}
              disabled={!canContinueFromMap}
              className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue to Review →
            </button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div className="mt-8">
          <p className="text-sm text-ink-500">
            Ready to submit <span className="font-semibold text-ink-900">{mappedRows.length}</span> propert
            {mappedRows.length === 1 ? "y" : "ies"}. Showing the first 10 below — final validation happens on
            submit.
          </p>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-100 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-ink-100 bg-ink-50 text-xs font-semibold uppercase text-ink-500">
                <tr>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">City / State / ZIP</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Beds / Baths</th>
                  <th className="px-4 py-3">Sq Ft</th>
                  <th className="px-4 py-3">Est. Value</th>
                </tr>
              </thead>
              <tbody>
                {mappedRows.slice(0, 10).map((row, i) => (
                  <tr key={i} className="border-b border-ink-50 last:border-0">
                    <td className={`px-4 py-2 ${!row.addressLine1 ? "font-semibold text-red-600" : "text-ink-900"}`}>
                      {row.addressLine1 || "missing"}
                    </td>
                    <td className="px-4 py-2 text-ink-600">
                      {[row.city, row.state, row.zip].filter(Boolean).join(", ") || "missing"}
                    </td>
                    <td className="px-4 py-2 text-ink-600">{row.propertyType || "missing"}</td>
                    <td className="px-4 py-2 text-ink-600">{row.bedrooms || "—"} / {row.bathrooms || "—"}</td>
                    <td className="px-4 py-2 text-ink-600">{row.squareFeet || "—"}</td>
                    <td className="px-4 py-2 text-ink-600">{row.zillowEstimate || "missing"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {submitError && <p className="mt-4 text-sm text-red-600">{submitError}</p>}

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setStep("map")}
              className="rounded-xl border border-ink-200 px-5 py-3 text-sm font-semibold text-ink-700 hover:bg-ink-50"
            >
              ← Back to Mapping
            </button>
            <button
              onClick={submitImport}
              disabled={submitting}
              className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting…" : `Submit ${mappedRows.length} Propert${mappedRows.length === 1 ? "y" : "ies"}`}
            </button>
          </div>
        </div>
      )}

      {step === "done" && summary && results && (
        <div className="mt-8">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-cash-100 bg-cash-50 p-5 text-center">
              <div className="text-2xl font-extrabold text-cash-700">{summary.created}</div>
              <div className="text-xs text-ink-500">Submitted</div>
            </div>
            <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-center">
              <div className="text-2xl font-extrabold text-red-700">{summary.errors}</div>
              <div className="text-xs text-ink-500">Errors</div>
            </div>
          </div>

          {summary.created > 0 && (
            <p className="mt-4 text-sm text-ink-600">
              Submitted properties now appear on your My Properties page as &quot;Submitted&quot; and are in the
              review queue — same as submitting one at a time.
            </p>
          )}

          <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-100 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-ink-100 bg-ink-50 text-xs font-semibold uppercase text-ink-500">
                <tr>
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Message</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.row} className="border-b border-ink-50 last:border-0">
                    <td className="px-4 py-2 text-ink-400">{r.row}</td>
                    <td className="px-4 py-2 text-ink-900">{r.address || "—"}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          r.status === "created" ? "bg-cash-100 text-cash-700" : "bg-red-100 text-red-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-ink-600">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={downloadResultsCsv}
              className="rounded-xl border border-ink-200 px-5 py-3 text-sm font-semibold text-ink-700 hover:bg-ink-50"
            >
              Download Results CSV
            </button>
            <button
              onClick={resetAll}
              className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Upload Another File
            </button>
            <Link
              href="/seller/properties"
              className="rounded-xl border border-ink-200 px-5 py-3 text-sm font-semibold text-ink-700 hover:bg-ink-50"
            >
              View My Properties
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

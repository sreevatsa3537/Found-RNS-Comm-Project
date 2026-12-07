import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, MapPin, Printer, QrCode, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CAMPUS_ZONES } from "@/types/found";

const QR_STATIONS = [
  {
    code: "RNS-LIB-01",
    zone: "Central Library",
    desk: "Ground Floor Circulation Counter",
    hours: "8:30 AM – 8:00 PM",
  },
  {
    code: "RNS-CSE-02",
    zone: "CSE Block",
    desk: "Department Reception · 1st Floor",
    hours: "9:00 AM – 5:00 PM",
  },
  {
    code: "RNS-HST-03",
    zone: "Hostel Block A & B",
    desk: "Hostel Warden Office",
    hours: "24/7 Caretaker Desk",
  },
  {
    code: "RNS-CAF-04",
    zone: "Main Cafeteria",
    desk: "Billing Counter · North Wing",
    hours: "8:00 AM – 6:30 PM",
  },
  {
    code: "RNS-SEC-05",
    zone: "Main Gate Security Office",
    desk: "Central Security Vault",
    hours: "24/7 Campus Security",
  },
  {
    code: "RNS-HTL-06",
    zone: "Hi-Tech Lab",
    desk: "Lab Coordinator Cabin",
    hours: "9:00 AM – 5:30 PM",
  },
];

export default function QRHubPage() {
  const [belongingName, setBelongingName] = useState("Laptop Sleeve · RNSIT");
  const [preferredDesk, setPreferredDesk] = useState<string>("CSE Block");
  const [shortNote, setShortNote] = useState("Return to CSE Dept Desk — thank you!");
  const [copied, setCopied] = useState(false);

  const tagUrl = `${window.location.origin}/report?type=found&tag=${encodeURIComponent(
    belongingName
  )}&zone=${encodeURIComponent(preferredDesk)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(tagUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="min-h-screen forest-ledger-bg py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="no-print mb-6 flex flex-col justify-between gap-4 sm:mb-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#E78368]">
              Campus QR Integrations
            </p>
            <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#F3EDE0] sm:text-5xl">
              QR Belonging Tags &amp; Drop-Point Posters
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#B4BFB0]">
              Scan-to-report posters pre-fill campus block coordinates, while
              personal tags let finders alert you without ever seeing your phone
              number.
            </p>
          </div>
          <Button
            variant="cream"
            className="w-full md:w-auto"
            onClick={() => window.print()}
          >
            <Printer className="size-4" />
            Print Current View
          </Button>
        </div>

        <Tabs defaultValue="personal">
          <TabsList className="no-print">
            <TabsTrigger value="personal">Personal Belonging QR Tag</TabsTrigger>
            <TabsTrigger value="stations">Campus Location QR Posters</TabsTrigger>
          </TabsList>

          <TabsContent value="personal">
            <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-12">
              <div className="no-print space-y-4 rounded-2xl border border-[#F3EDE0]/14 bg-[#1A3028]/90 p-5 sm:p-6 lg:col-span-6">
                <h2 className="font-editorial text-2xl font-semibold text-[#F3EDE0]">
                  Configure Privacy-Safe Tag
                </h2>
                <p className="text-xs text-[#B4BFB0]">
                  Attach this printed sticker to chargers, water bottles, lab
                  kits, or notebooks.
                </p>

                <div>
                  <label
                    htmlFor="hub-tag-name"
                    className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
                  >
                    Belonging Label
                  </label>
                  <Input
                    id="hub-tag-name"
                    value={belongingName}
                    onChange={(e) => setBelongingName(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="hub-tag-desk"
                    className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
                  >
                    Preferred Handover Desk
                  </label>
                  <select
                    id="hub-tag-desk"
                    value={preferredDesk}
                    onChange={(e) => setPreferredDesk(e.target.value)}
                    className="h-11 sm:h-10 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3 text-base sm:text-sm text-[#F3EDE0]"
                  >
                    {CAMPUS_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="hub-tag-note"
                    className="mb-1.5 block font-mono-code text-xs uppercase tracking-wider text-[#F3EDE0]"
                  >
                    Finder Note (Non-sensitive)
                  </label>
                  <Input
                    id="hub-tag-note"
                    value={shortNote}
                    onChange={(e) => setShortNote(e.target.value)}
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={handleCopyLink}
                  >
                    {copied ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    {copied ? "Tag URL Copied" : "Copy Tag URL"}
                  </Button>
                </div>

                <div className="rounded-xl border border-[#9AA896]/25 bg-[#0E1D18]/80 p-3.5 text-xs text-[#B4BFB0]">
                  <p className="flex items-center gap-1.5 font-medium text-[#F3EDE0]">
                    <ShieldCheck className="size-4 shrink-0 text-[#E78368]" />
                    Zero Personal Contact Exposure
                  </p>
                  <p className="mt-1">
                    Scanning opens FOUND&apos;s pre-filled Report form instead of
                    revealing your phone number or hostel room.
                  </p>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-6">
                <div className="print-card cream-paper-surface w-full max-w-sm rounded-2xl border-2 border-[#E5DCC9] p-6 text-[#142620] shadow-2xl sm:p-7">
                  <div className="flex items-center justify-between border-b border-[#142620]/15 pb-3">
                    <span className="font-script text-3xl text-[#D66B4F]">
                      Found
                    </span>
                    <Badge variant="forest">RNSIT TAG</Badge>
                  </div>

                  <div className="my-5 flex justify-center rounded-xl border border-[#142620]/12 bg-[#FAF7F0] p-4 sm:my-6 sm:p-5">
                    <QRCodeSVG
                      value={tagUrl}
                      size={176}
                      bgColor="#FAF7F0"
                      fgColor="#142620"
                      level="M"
                    />
                  </div>

                  <h3 className="font-editorial text-2xl font-semibold">
                    {belongingName || "Campus Belonging"}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 font-mono-code text-xs text-[#B8543A]">
                    <MapPin className="size-3.5 shrink-0" />
                    Drop-off: {preferredDesk}
                  </p>
                  <p className="mt-2 text-xs text-[#27463C]">{shortNote}</p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="stations">
            <div className="print-grid grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {QR_STATIONS.map((station) => {
                const stationUrl = `${window.location.origin}/report?type=found&zone=${encodeURIComponent(
                  station.zone
                )}`;
                return (
                  <div
                    key={station.code}
                    className="print-card cream-paper-surface flex flex-col rounded-2xl border border-[#E5DCC9] p-5 text-[#142620] sm:p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-xs font-semibold text-[#B8543A]">
                        {station.code}
                      </span>
                      <span className="font-script text-2xl text-[#D66B4F]">
                        Found
                      </span>
                    </div>

                    <h3 className="mt-2 font-editorial text-2xl font-semibold">
                      {station.zone}
                    </h3>
                    <p className="text-xs text-[#27463C]">{station.desk}</p>

                    <div className="my-5 flex justify-center rounded-xl border border-[#142620]/12 bg-[#FAF7F0] p-4">
                      <QRCodeSVG
                        value={stationUrl}
                        size={140}
                        bgColor="#FAF7F0"
                        fgColor="#142620"
                      />
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#142620]/12 pt-3 text-[11px] text-[#27463C]">
                      <span className="flex items-center gap-1 font-mono-code">
                        <QrCode className="size-3.5 text-[#D66B4F]" />
                        Scan to log item
                      </span>
                      <span>{station.hours}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

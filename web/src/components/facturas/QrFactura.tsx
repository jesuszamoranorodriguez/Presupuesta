"use client";

import QRCode from "react-qr-code";

type Props = {
  value: string;
};

export function QrFactura({ value }: Props) {
  return (
    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
      <div
        role="img"
        aria-label="Código QR VeriFactu de la factura"
        className="inline-flex w-fit border border-tinta/15 bg-white p-3 print:border-tinta/20"
      >
        <QRCode value={value} size={176} level="M" bgColor="#ffffff" fgColor="#14232b" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-tinta/55">Contenido QR</p>
        <p className="mt-1 break-all rounded-none border border-tinta/15 bg-tinta/[0.03] p-3 font-mono text-xs text-tinta/75">
          {value}
        </p>
      </div>
    </div>
  );
}

"use client";

import { useId, useState } from "react";
import { BadgeCheck, CircleAlert, Sparkles } from "lucide-react";
import {
  detectStandardPlateType,
  formatPlateForDisplay,
  isSpecialPlateType,
  isValidPlate,
  plateErrorMessage,
  plateFormats,
  sanitizePlateInput,
  specialPlateTypes,
  standardPlateTypes,
  type PlateType,
} from "@/lib/vehiculos/placas";

export function PlateField({
  defaultPlate = "",
  defaultType = null,
}: {
  defaultPlate?: string;
  defaultType?: PlateType | null;
}) {
  const id = useId();
  const initialPlate = sanitizePlateInput(defaultPlate);
  const [plate, setPlate] = useState(initialPlate);
  const [special, setSpecial] = useState(
    defaultType ? isSpecialPlateType(defaultType) : false,
  );
  const [specialType, setSpecialType] = useState<PlateType>(
    defaultType && isSpecialPlateType(defaultType) ? defaultType : "remolque",
  );
  const [touched, setTouched] = useState(Boolean(defaultPlate));

  const detected = special ? null : detectStandardPlateType(plate);
  const type: PlateType | null = special ? specialType : detected;
  const maxLength = special ? plateFormats[specialType].maxLength : 6;
  const valid = type ? isValidPlate(plate, type) : false;
  const showError = touched && plate.length > 0 && !valid;

  return (
    <fieldset className="space-y-3 sm:col-span-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="min-w-0 flex-1 text-sm font-medium text-ink" htmlFor={`${id}-placa`}>
          Placa *
          <input
            aria-describedby={`${id}-ayuda`}
            aria-invalid={showError}
            autoComplete="off"
            className={`mt-1.5 w-full rounded-lg border px-3 py-2.5 font-mono text-base uppercase tracking-[0.18em] ${showError ? "border-danger" : "border-line"}`}
            id={`${id}-placa`}
            inputMode="text"
            maxLength={maxLength + 4}
            name="placa"
            onBlur={() => setTouched(true)}
            onChange={(event) => setPlate(sanitizePlateInput(event.target.value, maxLength))}
            placeholder={special ? plateFormats[specialType].example : "ABC123"}
            required
            spellCheck={false}
            value={plate}
          />
        </label>
        <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-mist">
          <input
            checked={special}
            className="size-4 accent-[var(--primary)]"
            onChange={(event) => {
              setSpecial(event.target.checked);
              setPlate((current) =>
                sanitizePlateInput(
                  current,
                  event.target.checked ? plateFormats[specialType].maxLength : 6,
                ),
              );
            }}
            type="checkbox"
          />
          <Sparkles aria-hidden="true" className="text-muted" size={15} />
          Placa especial
        </label>
      </div>

      {special && (
        <div className="rounded-xl border border-line bg-mist/60 p-3">
          <label className="block text-sm font-medium text-ink">
            Tipo de placa especial *
            <select
              className="mt-1.5 block w-full rounded-lg border border-line px-3 py-2.5 text-sm text-ink"
              onChange={(event) => {
                const next = event.target.value as PlateType;
                setSpecialType(next);
                setPlate((current) => sanitizePlateInput(current, plateFormats[next].maxLength));
              }}
              value={specialType}
            >
              {specialPlateTypes.map((value) => (
                <option key={value} value={value}>
                  {plateFormats[value].label} · {plateFormats[value].example}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-2 text-xs leading-5 text-muted">
            Formato: {plateFormats[specialType].description}.
          </p>
        </div>
      )}

      <input name="tipo_placa" type="hidden" value={type ?? ""} />

      <div aria-live="polite" className="text-xs leading-5" id={`${id}-ayuda`}>
        {valid && type ? (
          <p className="flex items-center gap-1.5 font-medium text-success">
            <BadgeCheck aria-hidden="true" size={15} />
            {plateFormats[type].label}: {formatPlateForDisplay(plate, type)}
          </p>
        ) : showError ? (
          <p className="flex items-start gap-1.5 text-danger" role="alert">
            <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
            {plateErrorMessage(type)}
          </p>
        ) : special ? (
          <p className="text-muted">Escribe solo letras y números, sin espacios ni guiones.</p>
        ) : (
          <p className="text-muted">
            Formatos válidos:{" "}
            {standardPlateTypes
              .map((value) => `${plateFormats[value].example} (${plateFormats[value].label.toLowerCase()})`)
              .join(", ")}
            . Solo letras y números; los espacios y guiones se quitan solos.
          </p>
        )}
      </div>
    </fieldset>
  );
}

"use client";

import { useFormik } from "formik";
import { Label } from "../label";
import { Checkbox } from "../checkbox";

interface FormCheckboxProps {
  formik: ReturnType<typeof useFormik<any>>;
  name: string;
  label: string;
  options: { id: string; label: string }[];
  optionsLabel?: string;
}

export default function FormCheckbox({
  formik,
  name,
  label,
  options,
  optionsLabel,
}: FormCheckboxProps) {
  const handleCheckboxChange = (optionId: string) => {
    const currentValues = formik.values[name] || [];
    const newValues = currentValues.includes(optionId)
      ? currentValues.filter((id: string) => id !== optionId)
      : [...currentValues, optionId];
    formik.setFieldValue(name, newValues);
  };

  return (
    <div className="space-y-4">
      <Label className="text-lg font-medium">{label}</Label>
      <div className="space-y-2 p-4">
        <Label>{optionsLabel || "Available options"}</Label>
        {options.map((option) => (
          <div
            key={option.id}
            className="flex items-center space-x-2 p-2 bg-gray-50"
          >
            <Checkbox
              id={`${name}-${option.id}`}
              checked={formik.values[name]?.includes(option.id)}
              onCheckedChange={() => handleCheckboxChange(option.id)}
            />
            <Label htmlFor={`${name}-${option.id}`} className="font-normal">
              {option.label}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );
}

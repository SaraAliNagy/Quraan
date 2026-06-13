"use client";

import { useFormik } from "formik";
import { Label } from "../label";
import { Textarea } from "../textarea";

interface FormTextareaProps {
  formik: ReturnType<typeof useFormik<any>>;
  name: string;
  label: string;
  placeholder?: string;
  dir?: "ltr" | "rtl";
  className?: string;
}

export default function FormTextarea({
  formik,
  name,
  label,
  placeholder,
  dir,
  className,
}: FormTextareaProps) {
  const error = formik.touched[name] && formik.errors[name];

  return (
    <div className={`mb-4 ${className}`}>
      <Label htmlFor={name} className="mb-2 block">
        {label}
      </Label>
      <Textarea
        id={name}
        placeholder={placeholder}
        dir={dir}
        className={error ? "border-red-500" : ""}
        {...formik.getFieldProps(name)}
      />
      {error ? (
        <p className="text-red-500 text-xs mt-1">{error as string}</p>
      ) : null}
    </div>
  );
}

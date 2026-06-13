import { cn } from "@workspace/ui/lib/utils";
import { type FormikContextType } from "formik";
import React, { useMemo } from "react";
import { Label } from "../label";
import { Input } from "../input";

/**
 * @interface FormInputProps
 * @description Defines the properties for the FormInput component.
 * @extends React.InputHTMLAttributes<HTMLInputElement> - Allows all standard HTML input attributes.
 * @property {FormikContextType<any>} formik - The Formik context to manage form state and actions.
 * @property {string} label - The label text to display for the input field.
 * @property {string} name - The name attribute for the input field, used for Formik integration.
 * @property {string} [type="text"] - The type of the input field (e.g., "text", "password", "email"). Defaults to "text".
 */
interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  formik: FormikContextType<any>;
  label?: string;
  name: string;
  type?: string;
  Icon?: React.ElementType;
}

export default function FormInput({
  formik,
  label,
  name,
  type = "text",
  Icon,
  ...props
}: FormInputProps) {
  const fieldProps = formik.getFieldProps(name);
  const fieldMeta = formik.getFieldMeta(name);

  const isError = useMemo(
    () => Boolean(fieldMeta.touched && fieldMeta.error),
    [fieldMeta.touched, fieldMeta.error]
  );
  return (
    <div className="relative flex flex-col space-y-2">
      {label && <Label htmlFor={name}>{label}</Label>}
      <div className="relative">
        {Icon && (
          <span className="absolute ltr:right-auto ltr:left-3 rtl:left-auto rtl:right-3 flex h-full items-center justify-center">
            <Icon
              className={cn(
                "z-10 h-5 w-5 text-primary-300",
                isError && "text-red-500"
              )}
            />
          </span>
        )}
        <Input
          {...props}
          {...fieldProps}
          id={name}
          type={type}
          className={cn(
            props.className,
            Icon ? "pl-10 rtl:pr-10 pr-3" : "px-3",
            isError && "!ring-red-500 !border-red-500"
          )}
        />
      </div>
      {isError ? (
        <div className="-mb-3 ps-3 w-full flex text-xs text-red-600">
          {String(fieldMeta.error)}
        </div>
      ) : null}
    </div>
  );
}

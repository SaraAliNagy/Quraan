import { type FormikContextType } from "formik";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../select";
import { useMemo } from "react";
import { Label } from "../label";
import { cn } from "@workspace/ui/lib/utils";

interface FormSelectProps {
  formik: FormikContextType<any>;
  label?: string;
  name: string;
  options: { value: any; label: string }[];
  placeholder?: string;
  noOptionsMessage?: string;
  disabled?: boolean;
}

export default function FormSelect({
  formik,
  label,
  name,
  options,
  placeholder,
  noOptionsMessage = "No options to show",
  disabled,
}: FormSelectProps) {
  // Helper function to get nested value from formik.values
  const getNestedValue = (obj: any, path: string) => {
    return path.split(".").reduce((current, key) => {
      // Handle array access with brackets like capabilities[0]
      const arrayMatch = key.match(/^(\w+)\[(\d+)\]$/);
      if (arrayMatch && arrayMatch[1] && arrayMatch[2]) {
        const arrayName = arrayMatch[1];
        const index = parseInt(arrayMatch[2], 10);
        return current?.[arrayName]?.[index];
      }
      return current?.[key];
    }, obj);
  };

  // Helper function to check if nested field is touched
  const getNestedTouched = (obj: any, path: string) => {
    return path.split(".").reduce((current, key) => {
      const arrayMatch = key.match(/^(\w+)\[(\d+)\]$/);
      if (arrayMatch && arrayMatch[1] && arrayMatch[2]) {
        const arrayName = arrayMatch[1];
        const index = parseInt(arrayMatch[2], 10);
        return current?.[arrayName]?.[index];
      }
      return current?.[key];
    }, obj);
  };

  // Helper function to get nested error
  const getNestedError = (obj: any, path: string) => {
    return path.split(".").reduce((current, key) => {
      const arrayMatch = key.match(/^(\w+)\[(\d+)\]$/);
      if (arrayMatch && arrayMatch[1] && arrayMatch[2]) {
        const arrayName = arrayMatch[1];
        const index = parseInt(arrayMatch[2], 10);
        return current?.[arrayName]?.[index];
      }
      return current?.[key];
    }, obj);
  };

  const fieldError = getNestedError(formik.errors, name);
  const fieldTouched = getNestedTouched(formik.touched, name);
  const fieldValue = getNestedValue(formik.values, name);

  const isError = useMemo(
    () => Boolean(fieldTouched && fieldError),
    [fieldTouched, fieldError]
  );

  return (
    <div className="relative flex flex-col space-y-2">
      {label && <Label htmlFor={name}>{label}</Label>}
      <Select
        onValueChange={(value) => formik.setFieldValue(name, value)}
        value={fieldValue?.toString()}
        disabled={disabled}
      >
        <SelectTrigger
          className={cn(
            "border-border !text-body-500 !h-9 !w-full",
            isError && "!ring-red-500 !border-red-500"
          )}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.length > 0 ? (
            options.map((option) => (
              <SelectItem key={option.value} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))
          ) : (
            <p className="text-center py-2">{noOptionsMessage}</p>
          )}
        </SelectContent>
      </Select>
      {isError ? (
        <div className="w-full flex text-xs text-red-600">
          {String(fieldError)}
        </div>
      ) : null}
    </div>
  );
}

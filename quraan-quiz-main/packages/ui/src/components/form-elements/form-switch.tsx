import { type FormikContextType } from "formik";
import { useMemo } from "react";
import { Switch } from "../switch";
import { Label } from "../label";
import { cn } from "@workspace/ui/lib/utils";

interface FormSwitchProps {
  formik: FormikContextType<any>;
  label?: string;
  name: string;
}

export default function FormSwitch({ formik, label, name }: FormSwitchProps) {
  const isError = useMemo(
    () => Boolean(formik.touched[name] && formik.errors[name]),
    [formik.touched[name], formik.errors[name]]
  );

  return (
    <div className="relative flex flex-col space-y-2">
      <div className="flex items-center space-x-2">
        <Switch
          id={name}
          checked={formik.values[name]}
          onCheckedChange={(value) => {
            formik.setFieldValue(name, value);
          }}
          onBlur={() => formik.setFieldTouched(name, true)}
          className={cn(isError && "!ring-red-500 !border-red-500")}
        />
        {label && <Label htmlFor={name}>{label}</Label>}
      </div>
      {isError ? (
        <div className="w-full flex text-xs text-red-600">
          {String(formik.errors[name])}
        </div>
      ) : null}
    </div>
  );
}

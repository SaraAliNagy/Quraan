import { type FormikContextType } from "formik";
import React, { useMemo } from "react";
import {
  isPossiblePhoneNumber,
  isValidPhoneNumber,
  type Country,
} from "react-phone-number-input";
import {
  cn,
  COUNTRY_PHONE_PATTERNS,
  DEFAULT_PHONE_COUNTRY,
} from "@workspace/ui/lib/utils";
import { E164Number, PhoneNumberInput } from "../phone";
import { Label } from "../label";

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
  label: string;
  name: string;
  type?: string;
  notRequired?: boolean;
}

export default function FormPhoneNumber({
  formik,
  label,
  name,
  notRequired,
  ...props
}: FormInputProps) {
  const isError = useMemo(
    () => Boolean(formik.touched[name] && formik.errors[name]),
    [formik.touched[name], formik.errors[name]]
  );
  /**
   * Handles phone number changes
   * @param value - The new phone number value
   */
  const handleChange = (value: E164Number | undefined) => {
    formik.setFieldValue(name, value);
    // Trigger validation
    formik.validateField(name);
  };

  // Set up field-level validation for Formik
  React.useEffect(() => {
    const country: Country =
      formik.values[`${name}Country`] || DEFAULT_PHONE_COUNTRY;
    formik.registerField(name, {
      validate:
        notRequired == true
          ? () => {}
          : (value) => {
              if (!value) {
                return "Phone number is required";
              }
              if (!isPossiblePhoneNumber(value as string)) {
                return "Invalid phone number format";
              }
              if (!isValidPhoneNumber(value as string, country)) {
                return "Please enter a valid phone number for the selected country";
              }

              // Country-specific pattern validation
              const countryPattern = COUNTRY_PHONE_PATTERNS[country];
              if (countryPattern) {
                const regex = new RegExp(countryPattern.pattern);
                const cleanNumber = (value as string).replace(/\s+/g, ""); // Remove spaces for pattern matching
                if (!regex.test(cleanNumber)) {
                  return countryPattern.errorMessage;
                }
              }

              return undefined;
            },
    });

    // Cleanup
    return () => {
      formik.unregisterField(name);
    };
  }, [formik, name]);

  return (
    <div className="relative flex flex-col space-y-2" dir="ltr">
      <Label htmlFor={name} dir="rtl">
        {label}
      </Label>

      <PhoneNumberInput
        {...props}
        id={name}
        value={formik.values[name] as E164Number | undefined} // Cast to expected type
        onChange={handleChange} // Use new change handler with validation
        onCountryChange={(country: Country) =>
          formik.setFieldValue(`${name}Country`, country)
        }
        onBlur={() => formik.setFieldTouched(name, true)} // Mark field as touched on blur
        className={cn(
          props.className,
          isError && "!ring-red-500 border-red-500"
        )}
      />

      {isError ? (
        <div className="ltr:justify-start rtl:justify-end w-full flex text-xs text-red-600">
          {String(formik.errors[name])}
        </div>
      ) : null}
    </div>
  );
}

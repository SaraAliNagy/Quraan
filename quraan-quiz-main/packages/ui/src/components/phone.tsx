"use client";

import * as React from "react";
import PhoneInput, {
  type Props as PhoneInputProps,
  type Value as E164Number,
  type Country,
  getCountries,
  getCountryCallingCode,
  formatPhoneNumberIntl,
  parsePhoneNumber,
} from "react-phone-number-input";
import ar from "react-phone-number-input/locale/ar.json";
import Select from "react-select";
import { cn, DEFAULT_PHONE_COUNTRY } from "../lib/utils";

// Custom type for the country select options
interface CountryOption {
  value: Country;
  label: string;
  flag: string;
}

// Helper function to create country options
const createCountryOptions = (
  locale: Record<string, string>
): CountryOption[] => {
  return getCountries().map((country) => ({
    value: country,
    label: `${locale[country]} (+${getCountryCallingCode(country)})`,
    flag: `https://purecatamphetamine.github.io/country-flag-icons/3x2/${country}.svg`,
  }));
};

/**
 * Props for the PhoneNumberInput component.
 * Extends the base props from react-phone-number-input.
 *
 * @property {string} [className] - Optional CSS class names for custom styling.
 * @property {(value: E164Number | undefined) => void} onChange - Callback function for when the input value changes.
 * @property {E164Number | undefined} value - The current value of the phone number input.
 * @property {string} [defaultCountry] - The default country to display (e.g., "US", "EG").
 * @property {boolean} [international] - If true, displays the country select and formats the number internationally.
 * @property {boolean} [withCountryCallingCode] - If true, displays the country calling code next to the flag.
 */
export interface PhoneNumberInputProps
  extends Omit<
    PhoneInputProps<React.InputHTMLAttributes<HTMLInputElement>>,
    // Omit properties we are defining/handling explicitly or providing defaults for
    | "value"
    | "onChange"
    | "className"
    | "defaultCountry"
    | "international"
    | "withCountryCallingCode"
  > {
  className?: string;
  value?: E164Number;
  onChange?: (value?: E164Number) => void;
  // Explicitly define props for which our wrapper provides defaults, matching library's optionality
  defaultCountry?: Country;
  international?: boolean;
  withCountryCallingCode?: boolean;
  // placeholder is part of PhoneInputProps and can be passed via ...restProps
}

/**
 * A shared phone number input component with country code selection.
 * This component wraps the 'react-phone-number-input' library to provide
 * a styled and reusable phone input field for the application.
 *
 * It includes basic styling to align with the project's UI components and
 * allows for further customization via the `className` prop.
 *
 * @param {PhoneNumberInputProps} props - The properties for the component.
 * @param {React.Ref<React.ElementRef<typeof PhoneInput>>} ref - Forwarded ref to the PhoneInput component instance.
 * @returns {JSX.Element} The JSX element for the phone number input.
 */
/**
 * Length is intentionally NOT capped at the HTML level. react-phone-number-input
 * uses libphonenumber's metadata to format and limit the national number for the
 * selected country as you type, and emits the value in E.164 (e.g. +966501234567)
 * via onChange. A fixed maxLength on the rendered (formatted, "+CC ... ") string
 * truncated valid numbers (e.g. Saudi). Validate per-country with
 * `isValidPhoneNumber` from react-phone-number-input where needed.
 */
const PhoneNumberInput = React.forwardRef<
  React.ElementRef<typeof PhoneInput>,
  PhoneNumberInputProps
>(
  (
    {
      className,
      value,
      onChange,
      // Props with defaults, now explicitly defined in PhoneNumberInputProps
      defaultCountry = DEFAULT_PHONE_COUNTRY,
      international = true,
      withCountryCallingCode = true,
      ...restProps // Contains other valid PhoneInputProps not explicitly handled
    },
    ref
  ) => {
    return (
      <PhoneInput
        countrySelectComponent={({ value, onChange, ...rest }) => {
          const locale = ar;
          const countryOptions = createCountryOptions(locale);
          const selectedOption = countryOptions.find(
            (option) => option.value === value
          );
          const defaultOption = countryOptions.find(
            (option) => option.value === defaultCountry
          );

          return (
            <Select
              {...rest}
              defaultValue={defaultOption}
              value={selectedOption || defaultOption}
              onChange={(option) => onChange((option as CountryOption)?.value)}
              options={countryOptions}
              className="w-14 mx-0.5"
              classNamePrefix="country-select"
              formatOptionLabel={(option: CountryOption, meta) => (
                <div
                  className={cn(
                    "flex items-center",
                    meta.context == "menu" && "gap-2"
                  )}
                >
                  <img
                    src={option.flag}
                    alt={`${option.value} flag`}
                    className="h-4 w-6 rounded-sm object-cover"
                  />
                  {meta.context == "menu" && (
                    <span>{locale[option.value]}</span>
                  )}
                </div>
              )}
              styles={{
                control: (base) => ({
                  ...base,
                  border: "none",
                  minHeight: "unset",
                  background: "transparent",
                  boxShadow: "none",
                  "&:hover": {
                    border: "none",
                  },
                }),
                valueContainer: (base) => ({
                  ...base,
                  padding: "0",
                  gap: "8px",
                }),
                dropdownIndicator: (base) => ({
                  ...base,
                  padding: "0 4px",
                }),
                indicatorSeparator: () => ({
                  display: "none",
                }),
                menu: (base) => ({
                  ...base,
                  width: "200px",
                  zIndex: 50,
                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                }),
                option: (base, state) => ({
                  ...base,
                  backgroundColor: state.isSelected
                    ? "var(--color-primary-100)"
                    : state.isFocused
                      ? "var(--color-primary-50)"
                      : "transparent",
                  color: state.isSelected
                    ? "var(--color-primary-900)"
                    : "var(--foreground)",
                  cursor: "pointer",
                  ":active": {
                    backgroundColor: "var(--color-input)",
                  },
                  ":hover": {
                    backgroundColor: "var(--color-input)",
                  },
                }),
              }}
            />
          );
        }}
        dir="ltr"
        ref={ref}
        className={cn(
          "transition-all flex h-9 w-full items-center rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          // Styling for the input element within the PhoneInput component
          "[&_.PhoneInputInput]:flex-1 [&_.PhoneInputInput]:border-none [&_.PhoneInputInput]:bg-transparent [&_.PhoneInputInput]:text-base [&_.PhoneInputInput]:outline-none [&_.PhoneInputInput]:ring-0 [&_.PhoneInputInput]:focus:ring-0 md:[&_.PhoneInputInput]:text-sm",
          // Styling for the country select button
          // Updated country select styling
          "[&_.country-select__control]:mr-2 [&_.country-select__control]:rounded [&_.country-select__control]:p-1 [&_.country-select__single-value]:!m-0",
          // Styling for the flag icon
          "[&_.PhoneInputCountryIcon]:mr-1 [&_.PhoneInputCountryIcon]:rounded-sm [&_.PhoneInputCountryIcon]:shadow-sm",
          className
        )}
        value={value}
        onChange={onChange ?? (() => {})}
        // Pass explicitly handled props with their defaults
        defaultCountry={defaultCountry}
        international={international}
        withCountryCallingCode={withCountryCallingCode}
        // Prevent the user from deleting the country calling code prefix
        countryCallingCodeEditable={false}
        // Trim input to the maximum valid national length for the SELECTED
        // country (via libphonenumber metadata) — country-aware, so no fixed cap
        // and no truncation of valid numbers.
        limitMaxLength
        // Spread the rest of the library props
        {...restProps}
      />
    );
  }
);
PhoneNumberInput.displayName = "PhoneNumberInput";

interface PhoneNumberDisplayProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  value: string | null | undefined;
  fallback?: React.ReactNode;
  showFlag?: boolean;
}

const PhoneNumberDisplay = React.forwardRef<
  HTMLSpanElement,
  PhoneNumberDisplayProps
>(
  (
    { value, fallback = "-", showFlag = true, className, ...rest },
    ref
  ) => {
    if (!value) {
      return (
        <span ref={ref} className={className} {...rest}>
          {fallback}
        </span>
      );
    }

    const parsed = (() => {
      try {
        return parsePhoneNumber(value);
      } catch {
        return undefined;
      }
    })();
    const formatted = formatPhoneNumberIntl(value) || value;
    const country = parsed?.country;

    return (
      <span
        ref={ref}
        dir="ltr"
        className={cn("inline-flex items-center gap-1.5", className)}
        {...rest}
      >
        {showFlag && country ? (
          <img
            src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${country}.svg`}
            alt={`${country} flag`}
            className="h-3 w-4 rounded-sm object-cover shadow-sm"
          />
        ) : null}
        <span>{formatted}</span>
      </span>
    );
  }
);
PhoneNumberDisplay.displayName = "PhoneNumberDisplay";

export { PhoneNumberInput, PhoneNumberDisplay };
export type { E164Number }; // Exporting the type for convenience

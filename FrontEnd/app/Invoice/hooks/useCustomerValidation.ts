import { useState, useCallback } from 'react';

export interface CustomerData {
  name: string;
  phone: string;
  email: string;
}

export const useCustomerValidation = () => {
  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [emailError, setEmailError] = useState("");

  const validateName = useCallback((name: string) => name.trim().length > 0, []);
  
  const validatePhone = useCallback((phone: string) => /^\d{10,}$/.test(phone), []);
  
  const validateEmail = useCallback((email: string) => {
    if (!email) return true; // optional
    return /.+@.+\..+/.test(email);
  }, []);

  const validateCustomer = useCallback((
    customer: CustomerData,
    paymentMode: 'Credit' | 'Cash',
    requireCustomer: boolean = false
  ): boolean => {
    let isValid = true;

    if (paymentMode === "Credit") {
      const nameOk = validateName(customer.name);
      const phoneOk = validatePhone(customer.phone);
      setNameError(nameOk ? "" : "Customer name is required for Credit");
      setPhoneError(phoneOk ? "" : "Enter a valid phone number (digits only, min 10)");
      if (!nameOk || !phoneOk) {
        isValid = false;
      }
    } else if (paymentMode === "Cash" && requireCustomer) {
      const anyCustomerField = !!(customer.name?.trim() || customer.phone?.trim() || customer.email?.trim());
      if (anyCustomerField) {
        const phoneOk = validatePhone(customer.phone);
        setPhoneError(phoneOk ? "" : "Enter a valid phone number (digits only, min 10)");
        if (!phoneOk) {
          isValid = false;
        }
      }
    }

    const emailOk = validateEmail(customer.email);
    setEmailError(emailOk ? "" : "Enter a valid email address");
    if (!emailOk) {
      isValid = false;
    }

    return isValid;
  }, [validateName, validatePhone, validateEmail]);

  const clearErrors = useCallback(() => {
    setNameError("");
    setPhoneError("");
    setEmailError("");
  }, []);

  return {
    nameError,
    phoneError,
    emailError,
    validateCustomer,
    validateName,
    validatePhone,
    validateEmail,
    clearErrors,
  };
};


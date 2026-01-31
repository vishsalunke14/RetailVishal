import * as React from 'react';
import { Platform } from 'react-native';

type DateType = 'from' | 'to';

export type UsePeriodRangeOptions = {
  options?: string[];
  defaultPeriod?: string;
  initialRange?: string;
};

const DEFAULT_OPTIONS = ['Today', 'This Week', 'This Month', 'This Quarter', 'This Financial Year', 'Custom'];

const formatDDMMYYYY = (d: Date) => d.toLocaleDateString('en-GB');

const parseDDMMYYYY = (value: string) => {
  const [dd, mm, yyyy] = value.split('/');
  const day = parseInt(dd || '1', 10);
  const month = parseInt(mm || '1', 10) - 1;
  const year = parseInt(yyyy || '1970', 10);
  return new Date(year, month, day);
};

const formatYYYYMMDD = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const calculateDateRange = (period: string, fallbackRange: string) => {
  const today = new Date();
  const endDate = new Date(today);
  let startDate: Date;

  switch (period) {
    case 'Today':
      startDate = new Date(today);
      break;
    case 'This Week': {
      startDate = new Date(today);
      const day = startDate.getDay();
      const diff = startDate.getDate() - day + (day === 0 ? -6 : 1);
      startDate.setDate(diff);
      break;
    }
    case 'This Month':
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
      break;
    case 'This Quarter': {
      const quarter = Math.floor(today.getMonth() / 3);
      startDate = new Date(today.getFullYear(), quarter * 3, 1);
      break;
    }
    case 'This Financial Year': {
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      startDate = currentMonth < 3 ? new Date(currentYear - 1, 3, 1) : new Date(currentYear, 3, 1);
      break;
    }
    case 'This Year':
      startDate = new Date(today.getFullYear(), 0, 1);
      break;
    default:
      return fallbackRange;
  }

  return `${formatDDMMYYYY(startDate)} TO ${formatDDMMYYYY(endDate)}`;
};

export const usePeriodRange = (params?: UsePeriodRangeOptions) => {
  const {
    options = DEFAULT_OPTIONS,
    defaultPeriod = options[0],
    initialRange = calculateDateRange(defaultPeriod, `${formatDDMMYYYY(new Date())} TO ${formatDDMMYYYY(new Date())}`),
  } = params || {};

  const [selectedPeriod, setSelectedPeriod] = React.useState(defaultPeriod);
  const [dateRange, setDateRange] = React.useState(initialRange);
  const [showCalendar, setShowCalendar] = React.useState(false);
  const [selectedDateType, setSelectedDateType] = React.useState<DateType>('from');
  const [tempSelectedDate, setTempSelectedDate] = React.useState<Date>(new Date());

  const handlePeriodSelect = (period: string) => {
    if (period === 'Custom') {
      setSelectedPeriod('Custom');
      setShowCalendar(false);
      return;
    }
    const range = calculateDateRange(period, dateRange);
    setSelectedPeriod(period);
    setDateRange(range);
    setShowCalendar(false);
  };

  const handleDatePickerChange = (event: any, picked?: Date) => {
    if (Platform.OS === 'android') setShowCalendar(false);
    if (event?.type === 'dismissed') return;
    const chosen = picked ?? tempSelectedDate;
    const [currentFromDate, currentToDate] = dateRange.includes(' TO ')
      ? dateRange.split(' TO ')
      : [dateRange, dateRange];
    const formatted = formatDDMMYYYY(chosen);
    if (selectedDateType === 'from') {
      setDateRange(`${formatted} TO ${currentToDate}`);
    } else {
      setDateRange(`${currentFromDate} TO ${formatted}`);
    }
    setTempSelectedDate(chosen);
  };

  const handleCalendarPress = (type: DateType) => {
    setSelectedDateType(type);
    const [currentFromDate, currentToDate] = dateRange.includes(' TO ')
      ? dateRange.split(' TO ')
      : [dateRange, dateRange];
    setTempSelectedDate(parseDDMMYYYY(type === 'from' ? currentFromDate : currentToDate));
    setShowCalendar(true);
  };

  const [fromDate, toDate] = dateRange.includes(' TO ')
    ? dateRange.split(' TO ')
    : [dateRange, dateRange];

  return {
    selectedPeriod,
    dateRange,
    fromDate,
    toDate,
    showCalendar,
    selectedDateType,
    tempSelectedDate,
    periodOptions: options,
    setShowCalendar,
    setTempSelectedDate,
    setDateRange,
    setSelectedPeriod,
    handlePeriodSelect,
    handleDatePickerChange,
    handleCalendarPress,
    formatYYYYMMDD,
    parseDDMMYYYY,
  };
};

export { formatDDMMYYYY, parseDDMMYYYY, formatYYYYMMDD };


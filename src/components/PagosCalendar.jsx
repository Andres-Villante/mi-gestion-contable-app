import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CreditCard } from 'lucide-react';

function getPaymentDates(paymentHistory) {
  return paymentHistory.map(p => {
    const d = p.date?.toDate ? p.date.toDate() : new Date(p.date);
    return d.toISOString().slice(0, 10);
  });
}

function generateMonthDays(year, month) {
  const days = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  for (let i = 0; i < startDay; i++) {
    days.push(null);
  }
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push(new Date(year, month, d));
  }
  while (days.length % 7 !== 0) {
    days.push(null);
  }
  return days;
}

export default function PagosCalendar({ paymentHistory = [], minDate, maxDate, onSelectDate }) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const paymentDates = useMemo(() => getPaymentDates(paymentHistory), [paymentHistory]);

  const monthDays = useMemo(() => generateMonthDays(currentMonth.getFullYear(), currentMonth.getMonth()), [currentMonth]);

  const min = minDate ? new Date(minDate) : null;
  const max = maxDate ? new Date(maxDate) : new Date();

  // Si no hay min, siempre se puede ir al pasado
  const canPrev = !min || (currentMonth.getFullYear() > min.getFullYear() || (currentMonth.getFullYear() === min.getFullYear() && currentMonth.getMonth() > min.getMonth()));
  const canNext = max && (currentMonth.getFullYear() < max.getFullYear() || (currentMonth.getFullYear() === max.getFullYear() && currentMonth.getMonth() < max.getMonth()));

  const isSelectable = (day) => {
    if (!day) return false;
    if (min && day < min) return false;
    if (max && day > max) return false;
    return true;
  };

  return (
    <div className="bg-white rounded-lg p-2 sm:p-3 border border-gray-100 mt-2">
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => canPrev && setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} disabled={!canPrev} className="p-1 text-gray-500 disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-semibold text-sm sm:text-base text-gray-700">
          {currentMonth.toLocaleString('es-AR', { month: 'long', year: 'numeric' })}
        </span>
        <button onClick={() => canNext && setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} disabled={!canNext} className="p-1 text-gray-500 disabled:opacity-30">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <div key={i} className="text-xs text-center font-bold text-gray-400">{d}</div>
        ))}
        {monthDays.map((day, idx) => {
          if (!day) return <div key={idx} className="h-7 sm:h-8" />;
          const dateStr = day.toISOString().slice(0, 10);
          const isPaid = paymentDates.includes(dateStr);
          return (
            <button
              key={idx}
              type="button"
              className={`h-7 sm:h-8 w-full flex items-center justify-center rounded focus:outline-none transition-all ${isPaid ? 'bg-green-200 border border-green-500' : ''} ${isSelectable(day) ? 'hover:bg-blue-100 cursor-pointer' : 'opacity-30 cursor-not-allowed'}`}
              disabled={!isSelectable(day)}
              onClick={() => isSelectable(day) && onSelectDate && onSelectDate(dateStr)}
            >
              {isPaid ? <CreditCard className="h-4 w-4 text-green-700" /> : <span className="text-xs text-gray-700">{day.getDate()}</span>}
            </button>
          );
        })}
      </div>
      {/* Leyendas eliminadas para un diseño más limpio */}
    </div>
  );
}

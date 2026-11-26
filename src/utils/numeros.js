// numeros.js
// Para los campos de precio y cantidad en el celular: se usan como texto con
// teclado decimal (inputMode="decimal"), porque los type="number" en iOS no
// muestran la coma y con "1500,50" el valor puede quedar vacío.

// Deja solo números y un punto decimal; la coma se convierte en punto
// ("1500,50" → "1500.50"), así después parseFloat lo lee bien.
export const soloDecimal = (texto) =>
    String(texto ?? "")
        .replace(/,/g, ".")
        .replace(/[^\d.]/g, "")
        .replace(/(\..*)\./g, "$1");

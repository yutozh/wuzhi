export const formatTime = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  const second = date.getSeconds();

  return (
    [year, month, day].map(formatNumber).join("/") +
    " " +
    [hour, minute, second].map(formatNumber).join(":")
  );
};

const formatNumber = (n: number) => {
  const s = n.toString();
  return s[1] ? s : "0" + s;
};

export const formatToTwoDecimal = (input: string) => {
  let val = input.replace(/[^\d.]/g, "");
  const parts = val.split(".");
  if (parts.length > 1) val = parts[0] + "." + parts.slice(1).join("");
  if (val.startsWith(".")) val = "0" + val;
  if (val.indexOf(".") !== -1) {
    const [intPart, decPart] = val.split(".");
    val = intPart + "." + decPart.slice(0, 2);
  }
  if (!val.includes(".")) {
    val = val.replace(/^0+(\d)/, "$1");
    if (val === "") val = "0";
  } else {
    val = val.replace(/^0+(\d)/, "0$1");
  }
  return val;
};

export const toCents = (price: number) => Math.round(price * 100);
export const toPrice = (cents: number) => Number(cents) / 100;

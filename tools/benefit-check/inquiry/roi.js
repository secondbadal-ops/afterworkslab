(() => {
  const count = document.getElementById("roi-count");
  const wage = document.getElementById("roi-wage");
  const result = document.getElementById("roi-result");
  if (!count || !wage || !result) return;
  const render = () => {
    const times = Number(count.value);
    const hourly = Number(wage.value);
    if (!Number.isFinite(times) || !Number.isFinite(hourly) || times <= 0 || hourly <= 0) {
      result.textContent = "";
      return;
    }
    const monthly = 29000 / hourly * 60;
    const each = monthly / times;
    const fmt = (n) => Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
    result.textContent = `월 ${fmt(monthly)}분, 회당 ${fmt(each)}분을 아끼면 월 29,000원과 같아져요.`;
  };
  count.addEventListener("input", render);
  wage.addEventListener("input", render);
})();

const sections = [...document.querySelectorAll(".page-section")];
const navItems = [...document.querySelectorAll(".nav-item")];
const pageNames = {
  overview: "Обзор",
  verification: "Новая поверка",
  connection: "Подключение",
  documents: "Документы",
};

function showSection(id) {
  sections.forEach((section) => section.classList.toggle("active", section.id === id));
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.section === id));
  document.querySelector("#current-page").textContent = pageNames[id] || pageNames.overview;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navItems.forEach((item) => item.addEventListener("click", () => showSection(item.dataset.section)));
document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => showSection(button.dataset.go));
});

document.querySelectorAll('input[name="model"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    document.querySelector("#test-model").value = radio.value;
    updateFlowRange(radio.value);
  });
});
document.querySelector("#test-model").addEventListener("change", (event) => {
  document.querySelector(`input[name="model"][value="${event.target.value}"]`).checked = true;
  updateFlowRange(event.target.value);
});

function updateFlowRange(model) {
  document.querySelectorAll(".flow-input").forEach((input) => {
    input.max = model === "6" ? "10" : "16";
    input.placeholder = `0,016–${input.max}`;
  });
}

let rowCount = 0;
const rows = document.querySelector("#measurement-rows");
function addMeasurementRow() {
  rowCount += 1;
  const row = document.createElement("tr");
  row.innerHTML = `
    <td class="row-number">${rowCount}</td>
    <td><input class="flow-input" type="number" min="0.016" max="10" step="0.001" aria-label="Расход, м³/ч" placeholder="0,016–10" /></td>
    <td><input class="reference-volume" type="number" min="0" step="0.0001" aria-label="Эталонный объём, м³" placeholder="0,0000" /></td>
    <td><input class="meter-volume" type="number" min="0" step="0.0001" aria-label="Объём счётчика, м³" placeholder="0,0000" /></td>
    <td><button class="remove-row" type="button" aria-label="Удалить точку">×</button></td>`;
  row.querySelector(".remove-row").addEventListener("click", () => {
    row.remove();
    renumberRows();
  });
  rows.append(row);
  updateFlowRange(document.querySelector("#test-model").value);
}

function renumberRows() {
  [...rows.querySelectorAll("tr")].forEach((row, index) => {
    row.querySelector(".row-number").textContent = String(index + 1);
  });
  rowCount = rows.children.length;
}

document.querySelector("#add-row").addEventListener("click", addMeasurementRow);
addMeasurementRow();

document.querySelector("#calculate").addEventListener("click", () => {
  const result = document.querySelector("#result");
  const measurementRows = [...rows.querySelectorAll("tr")];
  if (!measurementRows.length) {
    result.hidden = false;
    result.className = "result-box error";
    result.textContent = "Добавьте хотя бы одну точку измерения.";
    return;
  }

  const calculations = [];
  for (const [index, row] of measurementRows.entries()) {
    const flowInput = row.querySelector(".flow-input");
    const referenceInput = row.querySelector(".reference-volume");
    const meterInput = row.querySelector(".meter-volume");
    const flow = Number(flowInput.value);
    const reference = Number(referenceInput.value);
    const meter = Number(meterInput.value);
    const maxFlow = document.querySelector("#test-model").value === "6" ? 10 : 16;
    if (
      !flowInput.value.trim() ||
      !referenceInput.value.trim() ||
      !meterInput.value.trim() ||
      !Number.isFinite(flow) ||
      flow < 0.016 ||
      flow > maxFlow ||
      !Number.isFinite(reference) ||
      reference <= 0 ||
      !Number.isFinite(meter) ||
      meter < 0
    ) {
      result.hidden = false;
      result.className = "result-box error";
      result.textContent = `В точке ${index + 1} укажите расход от 0,016 до ${maxFlow} м³/ч, положительный эталонный объём и объём счётчика.`;
      return;
    }
    calculations.push((meter - reference) / reference * 100);
  }

  result.hidden = false;
  result.className = "result-box";
  result.innerHTML = calculations.map((value, index) => {
    const formatted = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value);
    return `<strong>Точка ${index + 1}:</strong> ${formatted} %`;
  }).join("<br>");
});

const deviceUrl = document.querySelector("#device-url");
const connectionStatus = document.querySelector("#connection-status");
deviceUrl.value = localStorage.getItem("gazkontrol-device-url") || "";
deviceUrl.addEventListener("input", () => {
  const value = deviceUrl.value.trim();
  if (value) localStorage.setItem("gazkontrol-device-url", value);
  else localStorage.removeItem("gazkontrol-device-url");
  connectionStatus.textContent = value ? "Адрес сохранён" : "Адрес не задан";
});

document.querySelector("#open-device").addEventListener("click", () => {
  const value = deviceUrl.value.trim();
  const result = document.querySelector("#connection-status");
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported protocol");
    window.open(url.href, "_blank", "noopener,noreferrer");
    result.textContent = "Страница открыта";
  } catch {
    result.textContent = "Введите корректный HTTP(S)-адрес";
  }
});

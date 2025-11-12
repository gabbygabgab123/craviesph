const ctx = document.getElementById("salesChart").getContext("2d");

const chartData = {
  labels: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sept",
    "Oct",
    "Nov",
    "Dec",
  ],
  datasets: [],
};

const config = {
  type: "line",
  data: chartData,
  options: {
    scales: {
      y: {
        beginAtZero: true,
        min: 0,
        max: 40,
        ticks: {
          stepSize: 500,
        },
      },
    },
  },
};

const salesChart = new Chart(ctx, config);

function updateChart(newData, selectedMonth) {
  salesChart.data.datasets = [];

  if (newData && Array.isArray(newData) && newData.length > 0) {
    newData.forEach((product) => {
      console.log(product);
      const dailySales = product.sales[0];
      if (dailySales > 0) {
        const salesArray = new Array(12).fill(0);
        salesArray[selectedMonth - 1] = dailySales;

        salesChart.data.datasets.push({
          label: product.name,
          data: salesArray,
          borderColor: getRandomColor(),
          fill: false,
        });
      }
    });
    salesChart.update();
  } else {
    salesChart.data.datasets = [];
    salesChart.update();
    console.log("Walang valid na data para sa chart.");
  }
}

function fetchSalesDataByDate(date) {
  const selectedMonth = new Date(date).getMonth() + 1;
  const selectedDay = new Date(date).getDate();

  console.log(
    `Selected Date: ${date}, Month: ${selectedMonth}, Day: ${selectedDay}`
  );

  fetch(
    `/get-sales-data-by-date?date=${date}&month=${selectedMonth}&day=${selectedDay}`
  )
    .then((response) => response.json())
    .then((data) => {
      console.log("Data from backend:", data);
      updateChart(data, selectedMonth);
      updateSalesSummary(data);
    })
    .catch((error) =>
      console.error("Error fetching sales data by date:", error)
    );
}

function updateSalesSummary(data) {
  const salesList = document.getElementById("salesList");
  salesList.innerHTML = "";

  let totalSales = 0;

  data.forEach((product) => {
    const sales = parseFloat(product.totalSales);
    const li = document.createElement("li");
    li.textContent = `${product.name}: ${formatCurrency(sales)}`;
    salesList.appendChild(li);
    totalSales += sales;
  });

  document.getElementById(
    "dailyTotal"
  ).textContent = `Daily Total: ${formatCurrency(totalSales)}`;
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

document.getElementById("datePicker").addEventListener("change", (event) => {
  const selectedDate = event.target.value;
  fetchSalesDataByDate(selectedDate);
});

function getRandomColor() {
  const letters = "0123456789ABCDEF";
  let color = "#";
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
}

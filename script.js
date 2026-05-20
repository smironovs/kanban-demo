const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");
const logoutBtn = document.getElementById("logoutBtn");
const userBadge = document.getElementById("userBadge");

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const ticketForm = document.getElementById("ticketForm");

const registerError = document.getElementById("registerError");
const loginError = document.getElementById("loginError");
const ticketError = document.getElementById("ticketError");

const todoList = document.getElementById("todoList");
const progressList = document.getElementById("progressList");
const doneList = document.getElementById("doneList");

const searchInput = document.getElementById("searchInput");
const ownerFilter = document.getElementById("ownerFilter");
const statusFilter = document.getElementById("statusFilter");
const priorityFilter = document.getElementById("priorityFilter");

const openTicketModalBtn = document.getElementById("openTicketModalBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const ticketModal = document.getElementById("ticketModal");
const modalTitle = document.getElementById("modalTitle");

const regName = document.getElementById("regName");
const regEmail = document.getElementById("regEmail");
const regPassword = document.getElementById("regPassword");
const regPassword2 = document.getElementById("regPassword2");
const rememberMe = document.getElementById("rememberMe");
const regRole = document.getElementById("regRole");

const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");

const ticketTitle = document.getElementById("ticketTitle");
const ticketDescription = document.getElementById("ticketDescription");
const ticketPriority = document.getElementById("ticketPriority");
const ticketDueDate = document.getElementById("ticketDueDate");
const ticketTags = document.getElementById("ticketTags");

let users = JSON.parse(localStorage.getItem("users")) || [];
let tickets = JSON.parse(localStorage.getItem("tickets")) || [];
let currentUser =
  JSON.parse(sessionStorage.getItem("currentUser")) ||
  JSON.parse(localStorage.getItem("currentUser")) ||
  null;
let editingTicketId = null;
let draggedTicketId = null;

function saveUsers() {
  localStorage.setItem("users", JSON.stringify(users));
}

function saveTickets() {
  localStorage.setItem("tickets", JSON.stringify(tickets));
}

function saveCurrentUser(user, remember) {
  if (remember) {
    localStorage.setItem("currentUser", JSON.stringify(user));
    sessionStorage.removeItem("currentUser");
  } else {
    sessionStorage.setItem("currentUser", JSON.stringify(user));
    localStorage.removeItem("currentUser");
  }
}

function clearMessage(el) {
  el.textContent = "";
  el.classList.add("hidden");
}

function showMessage(el, msg) {
  el.textContent = msg;
  el.classList.remove("hidden");
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function openModal(isEdit = false) {
  modalTitle.textContent = isEdit ? "Rediģēt ticket" : "Jauns ticket";
  ticketModal.classList.remove("hidden");
}

function closeModal() {
  ticketModal.classList.add("hidden");
  ticketForm.reset();
  editingTicketId = null;
  clearMessage(ticketError);
}

function canEditTicket(ticket) {
  return currentUser.role === "admin" || ticket.ownerEmail === currentUser.email;
}

function renderOwnerFilter() {
  const currentValue = ownerFilter.value;
  const owners = [...new Set(tickets.map((ticket) => ticket.ownerEmail))];

  ownerFilter.innerHTML = `<option value="">Visi lietotāji</option>`;

  owners.forEach((email) => {
    const user = users.find((u) => u.email === email);
    const label = user ? `${user.name} (${user.email})` : email;
    const option = document.createElement("option");
    option.value = label;
    option.textContent = label;
    ownerFilter.appendChild(option);
  });

  ownerFilter.value = currentValue;
}

function renderAuthState() {
  if (currentUser) {
    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    logoutBtn.classList.remove("hidden");
    userBadge.classList.remove("hidden");
    userBadge.textContent = `${currentUser.name} (${currentUser.role})`;
  } else {
    authSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    logoutBtn.classList.add("hidden");
    userBadge.classList.add("hidden");
  }
  ticketModal.classList.add("hidden");
}

function createTicketCard(ticket) {
  const card = document.createElement("div");
  card.className = "ticket";
  card.draggable = true;
  card.dataset.id = ticket.id;

  const star = ticket.favorite ? "★" : "☆";
  const tags = ticket.tags?.length ? ticket.tags.join(", ") : "-";
  const due = ticket.dueDate || "-";

  card.innerHTML = `
    <h4>${ticket.title}<span class="badge ${ticket.priority.toLowerCase()}">${ticket.priority}</span></h4>
    <div class="ticket-meta">
      <div><strong>Owner:</strong> ${ticket.ownerName}</div>
      <div><strong>Due:</strong> ${due}</div>
      <div><strong>Tags:</strong> ${tags}</div>
      <div><strong>Favorite:</strong> <span class="star">${star}</span></div>
    </div>
    <p>${ticket.description}</p>
    <div class="ticket-actions"></div>
  `;

  card.addEventListener("dragstart", () => {
    draggedTicketId = ticket.id;
  });

  const actions = card.querySelector(".ticket-actions");

  ["Todo", "In Progress", "Done", "Archived"].forEach((status) => {
    if (ticket.status !== status) {
      const btn = document.createElement("button");
      btn.textContent = `Move to ${status}`;
      btn.onclick = () => {
        ticket.status = status;
        saveTickets();
        renderAll();
      };
      actions.appendChild(btn);
    }
  });

  const favoriteBtn = document.createElement("button");
  favoriteBtn.textContent = ticket.favorite ? "Unfavorite" : "Favorite";
  favoriteBtn.onclick = () => {
    ticket.favorite = !ticket.favorite;
    saveTickets();
    renderAll();
  };
  actions.appendChild(favoriteBtn);

  if (canEditTicket(ticket)) {
    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.onclick = () => {
      ticketTitle.value = ticket.title;
      ticketDescription.value = ticket.description;
      ticketPriority.value = ticket.priority;
      ticketDueDate.value = ticket.dueDate || "";
      ticketTags.value = ticket.tags ? ticket.tags.join(", ") : "";
      editingTicketId = ticket.id;
      openModal(true);
    };
    actions.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = () => {
      tickets = tickets.filter((t) => t.id !== ticket.id);
      saveTickets();
      renderAll();
    };
    actions.appendChild(deleteBtn);
  }

  const commentsBtn = document.createElement("button");
  commentsBtn.textContent = `Comments (${ticket.comments?.length || 0})`;
  commentsBtn.onclick = () => {
    const text = prompt("Pievieno komentāru:");
    if (text && text.trim()) {
      ticket.comments = ticket.comments || [];
      ticket.comments.push({
        text: text.trim(),
        author: currentUser.name,
        createdAt: new Date().toISOString(),
      });
      saveTickets();
      renderAll();
    }
  };
  actions.appendChild(commentsBtn);

  return card;
}

function renderTickets() {
  todoList.innerHTML = "";
  progressList.innerHTML = "";
  doneList.innerHTML = "";

  const query = searchInput.value.toLowerCase().trim();
  const owner = ownerFilter.value.toLowerCase().trim();
  const status = statusFilter.value;
  const priority = priorityFilter.value;

  const visibleTickets = tickets.filter((ticket) => {
    const matchesQuery =
      ticket.title.toLowerCase().includes(query) ||
      ticket.description.toLowerCase().includes(query);
    const ticketOwner = `${ticket.ownerName} (${ticket.ownerEmail})`.toLowerCase();
    const matchesOwner = !owner || ticketOwner.includes(owner);
    const matchesStatus = !status || ticket.status === status;
    const matchesPriority = !priority || ticket.priority === priority;
    return matchesQuery && matchesOwner && matchesStatus && matchesPriority;
  });

  visibleTickets.forEach((ticket) => {
    const card = createTicketCard(ticket);
    if (ticket.status === "Todo") todoList.appendChild(card);
    if (ticket.status === "In Progress") progressList.appendChild(card);
    if (ticket.status === "Done") doneList.appendChild(card);
  });
}

function renderAll() {
  renderOwnerFilter();
  renderTickets();
}

registerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearMessage(registerError);

  const name = regName.value.trim();
  const email = regEmail.value.trim().toLowerCase();
  const password = regPassword.value;
  const password2 = regPassword2.value;
  const role = regRole.value;

  if (!name || !email || !password || !password2) {
    showMessage(registerError, "Visi lauki ir jāaizpilda.");
    return;
  }

  if (!validateEmail(email)) {
    showMessage(registerError, "Nederīgs epasta formāts.");
    return;
  }

  if (password.length < 6) {
    showMessage(registerError, "Parolei jābūt vismaz 6 simbolus garai.");
    return;
  }

  if (password !== password2) {
    showMessage(registerError, "Paroles nesakrīt.");
    return;
  }

  if (users.some((u) => u.email === email)) {
    showMessage(registerError, "Šāds lietotājs jau eksistē.");
    return;
  }

  users.push({ name, email, password, role });
  saveUsers();
  registerForm.reset();
  showMessage(registerError, "Reģistrācija veiksmīga.");
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearMessage(loginError);

  const email = loginEmail.value.trim().toLowerCase();
  const password = loginPassword.value;

  const user = users.find((u) => u.email === email && u.password === password);

  if (!user) {
    showMessage(loginError, "Nepareizs epasts vai parole.");
    return;
  }

  currentUser = { name: user.name, email: user.email, role: user.role };
  saveCurrentUser(currentUser, rememberMe.checked);
  renderAuthState();
  loginForm.reset();
});

logoutBtn.addEventListener("click", () => {
  currentUser = null;
  localStorage.removeItem("currentUser");
  sessionStorage.removeItem("currentUser");
  renderAuthState();
});

openTicketModalBtn.addEventListener("click", () => openModal(false));
closeModalBtn.addEventListener("click", closeModal);
ticketModal.addEventListener("click", (e) => {
  if (e.target === ticketModal) closeModal();
});

ticketForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearMessage(ticketError);

  const title = ticketTitle.value.trim();
  const description = ticketDescription.value.trim();
  const priority = ticketPriority.value;
  const dueDate = ticketDueDate.value;
  const tags = ticketTags.value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  if (!title || !description) {
    showMessage(ticketError, "Nosaukums un apraksts ir obligāti.");
    return;
  }

  if (title.length < 3) {
    showMessage(ticketError, "Nosaukumam jābūt vismaz 3 simbolus garam.");
    return;
  }

  if (editingTicketId) {
    const ticket = tickets.find((t) => t.id === editingTicketId);
    if (ticket) {
      ticket.title = title;
      ticket.description = description;
      ticket.priority = priority;
      ticket.dueDate = dueDate;
      ticket.tags = tags;
    }
  } else {
    tickets.push({
      id: Date.now().toString(),
      title,
      description,
      priority,
      dueDate,
      tags,
      status: "Todo",
      ownerName: currentUser.name,
      ownerEmail: currentUser.email,
      favorite: false,
      comments: [],
    });
  }

  saveTickets();
  closeModal();
  renderAll();
});

searchInput.addEventListener("input", renderTickets);
ownerFilter.addEventListener("input", renderTickets);
statusFilter.addEventListener("change", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

["todoList", "progressList", "doneList"].forEach((id) => {
  const el = document.getElementById(id);
  el.addEventListener("dragover", (e) => e.preventDefault());
  el.addEventListener("drop", (e) => {
    e.preventDefault();
    const status = el.parentElement.dataset.status;
    const ticket = tickets.find((t) => t.id === draggedTicketId);
    if (ticket) {
      ticket.status = status;
      saveTickets();
      renderAll();
    }
  });
});

renderAuthState();
renderAll();
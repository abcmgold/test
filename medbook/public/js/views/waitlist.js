// Nhân viên: danh sách chờ (US-05, US-09, FR-002), đề xuất và thông báo (FR-014, FR-016).
import { state } from "../state.js";
import { api, el, escapeHtml, toast } from "../api.js";
import {
  empty,
  offerChip,
  offerRowState,
  onClick,
  renderNotifications,
  renderRail,
  shortDateTime,
} from "../ui.js";

const PRIORITY_LABELS = { urgent: "Khẩn cấp", high: "Cao", normal: "Thường" };
const PRIORITY_STATE = { urgent: "is-taken", high: "is-pending", normal: "is-open" };

function daysWaiting(iso) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
}

function specializationOptions(includeAll) {
  return [
    includeAll ? '<option value="">Tất cả chuyên khoa</option>' : "",
    ...state.specializations.map(
      (item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`,
    ),
  ].join("");
}

export function renderWaitlistDoctorOptions() {
  const specializationId = Number(el("waitlistSpecialization").value);
  const doctors = state.doctors.filter((doctor) => doctor.specializationId === specializationId);
  el("waitlistDoctor").innerHTML = [
    '<option value="">Bác sĩ bất kỳ trong chuyên khoa</option>',
    ...doctors.map(
      (doctor) => `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)}</option>`,
    ),
  ].join("");
}

export function renderWaitlistForm() {
  // Danh sách bệnh nhân lấy từ tài khoản demo có sẵn (không thêm API).
  el("waitlistPatient").innerHTML = state.users
    .filter((user) => user.role === "patient" && user.patientId)
    .map((user) => `<option value="${escapeHtml(user.patientId)}">${escapeHtml(user.name)}</option>`)
    .join("");
  el("waitlistSpecialization").innerHTML = specializationOptions(false);
  el("waitlistFilter").innerHTML = specializationOptions(true);
  renderWaitlistDoctorOptions();
}

export async function addWaitlistEntry(event) {
  event.preventDefault();
  await api("/api/waitlist", {
    method: "POST",
    body: JSON.stringify({
      patientId: Number(el("waitlistPatient").value),
      specializationId: Number(el("waitlistSpecialization").value),
      doctorId: el("waitlistDoctor").value ? Number(el("waitlistDoctor").value) : null,
      priority: el("waitlistPriority").value,
      note: el("waitlistNote").value.trim() || null,
    }),
  });
  el("waitlistNote").value = "";
  toast("Đã thêm vào danh sách chờ");
  await loadWaitlist();
}

export async function loadWaitlist() {
  if (state.user?.role !== "staff") return;

  const specializationId = el("waitlistFilter").value;
  const entries = await api(
    `/api/waitlist${specializationId ? `?specializationId=${encodeURIComponent(specializationId)}` : ""}`,
  );
  const list = el("waitlistEntries");
  if (!entries.length) {
    list.innerHTML = empty("Danh sách chờ đang trống.");
    return;
  }

  // Nhóm theo chuyên khoa; trong mỗi nhóm đúng thứ tự xét do API trả về.
  const groups = [];
  entries.forEach((entry) => {
    const last = groups[groups.length - 1];
    if (last && last[0] === entry.specialization) last[1].push(entry);
    else groups.push([entry.specialization, [entry]]);
  });

  list.innerHTML = groups
    .map(
      ([specialization, items]) => `
        <p class="rail-day">${escapeHtml(specialization)}</p>
        <ol class="rail">
          ${items
            .map(
              (entry, index) => `
                <li class="rail-row ${PRIORITY_STATE[entry.priority] || ""}">
                  <span class="rail-time"><b>#${index + 1}</b><i>${escapeHtml(PRIORITY_LABELS[entry.priority])}</i></span>
                  <span class="rail-card">
                    <span class="rail-main">
                      <span class="rail-title">${escapeHtml(entry.patientName)}</span>
                      <span class="rail-meta">
                        ${entry.doctorName ? `${escapeHtml(entry.doctorName)} · ` : ""}
                        Đăng ký ${escapeHtml(shortDateTime(entry.createdAt))} · đã chờ ${escapeHtml(daysWaiting(entry.createdAt))} ngày
                        ${entry.note ? ` · ${escapeHtml(entry.note)}` : ""}
                      </span>
                    </span>
                    <span class="rail-actions">
                      <button class="btn btn--danger btn--sm" data-remove-entry="${escapeHtml(entry.id)}">Gỡ</button>
                    </span>
                  </span>
                </li>
              `,
            )
            .join("")}
        </ol>
      `,
    )
    .join("");

  onClick(list, "[data-remove-entry]", async (button) => {
    await api(`/api/waitlist/${Number(button.dataset.removeEntry)}/remove`, { method: "POST", body: "{}" });
    toast("Đã gỡ khỏi danh sách chờ");
    await Promise.all([loadWaitlist(), loadStaffOffers()]);
    window.dispatchEvent(new CustomEvent("medbook:reload"));
  });
}

export async function loadStaffOffers() {
  if (state.user?.role !== "staff") return;

  const status = el("offerStatusFilter").value;
  const offers = await api(`/api/offers${status ? `?status=${encodeURIComponent(status)}` : ""}`);
  renderRail(el("staffOffers"), offers, {
    emptyText: "Không có đề xuất nào ở trạng thái này.",
    row: (offer) => ({
      state: offerRowState(offer.status),
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(offer.patientName)} · ${escapeHtml(offer.doctorName)}</span>
          <span class="rail-meta">
            ${escapeHtml(offer.specialization)}
            ${offer.status === "pending" ? ` · hạn ${escapeHtml(shortDateTime(offer.expiresAt))}` : ""}
          </span>
        </span>
        <span class="rail-actions">${offerChip(offer.status)}</span>
      `,
    }),
  });
}

export async function loadStaffNotifications() {
  if (state.user?.role !== "staff") return;
  renderNotifications(el("staffNotifications"), await api("/api/notifications"));
}

const { pool } = require("./pool");

async function migrate() {
  await pool.query(`
    create table if not exists patients (
      id serial primary key,
      name varchar(150) not null,
      phone varchar(30) not null
    );

    create table if not exists users (
      id serial primary key,
      name varchar(150) not null,
      email varchar(150) unique not null,
      demo_password varchar(80) not null default 'demo123',
      role varchar(20) not null check (role in ('patient', 'staff')),
      patient_id integer references patients(id)
    );

    alter table users add column if not exists demo_password varchar(80) not null default 'demo123';

    create table if not exists specializations (
      id serial primary key,
      name varchar(120) unique not null
    );

    create table if not exists doctors (
      id serial primary key,
      name varchar(150) not null,
      title varchar(150) not null,
      room varchar(50) not null,
      specialization_id integer not null references specializations(id)
    );

    create table if not exists slots (
      id serial primary key,
      doctor_id integer not null references doctors(id),
      date date not null,
      start_time time not null,
      end_time time not null,
      status varchar(20) not null default 'available' check (status in ('available', 'booked'))
    );

    create table if not exists appointments (
      id serial primary key,
      patient_id integer not null references patients(id),
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'booked' check (status in ('booked', 'confirmed', 'cancelled')),
      type varchar(20) not null default 'in_person' check (type in ('in_person', 'online')),
      created_at timestamptz not null default now()
    );

    create unique index if not exists one_active_appointment_per_slot
      on appointments(slot_id)
      where status in ('booked', 'confirmed');

  `);

  await migrateWaitingList();
}

// Danh sách chờ — specs/001-waiting-list/data-model.md. Chạy lại nhiều lần được.
async function migrateWaitingList() {
  await pool.query(`
    alter table slots drop constraint if exists slots_status_check;
    alter table slots add constraint slots_status_check
      check (status in ('available', 'booked', 'held'));

    create table if not exists waitlist_entries (
      id serial primary key,
      patient_id integer not null references patients(id),
      specialization_id integer not null references specializations(id),
      doctor_id integer references doctors(id),
      priority smallint not null check (priority in (1, 2, 3)),
      note varchar(500),
      status varchar(20) not null default 'waiting'
        check (status in ('waiting', 'scheduled', 'removed')),
      created_by integer not null references users(id),
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );

    create unique index if not exists one_waiting_entry_per_patient_spec
      on waitlist_entries(patient_id, specialization_id)
      where status = 'waiting';

    create index if not exists waitlist_entries_candidate_order
      on waitlist_entries(specialization_id, status, priority desc, created_at, id);

    create table if not exists appointment_offers (
      id serial primary key,
      waitlist_entry_id integer not null references waitlist_entries(id),
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'pending'
        check (status in ('pending', 'accepted', 'declined', 'expired', 'cancelled')),
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      responded_at timestamptz,
      appointment_id integer references appointments(id),
      reason varchar(50)
    );

    create unique index if not exists one_pending_offer_per_slot
      on appointment_offers(slot_id)
      where status = 'pending';

    create unique index if not exists one_pending_offer_per_entry
      on appointment_offers(waitlist_entry_id)
      where status = 'pending';

    create unique index if not exists one_offer_per_entry_slot
      on appointment_offers(waitlist_entry_id, slot_id);

    create index if not exists appointment_offers_status_expires
      on appointment_offers(status, expires_at);

    create table if not exists slot_release_events (
      id serial primary key,
      slot_id integer not null references slots(id),
      reason varchar(30) not null
        check (reason in ('cancelled', 'reopened', 'created', 'offer_closed')),
      created_at timestamptz not null default now(),
      processed_at timestamptz
    );

    create index if not exists slot_release_events_unprocessed
      on slot_release_events(created_at)
      where processed_at is null;

    create table if not exists notifications (
      id serial primary key,
      recipient_user_id integer references users(id),
      recipient_role varchar(20),
      type varchar(40) not null,
      message varchar(300) not null,
      offer_id integer references appointment_offers(id),
      created_at timestamptz not null default now(),
      constraint notifications_one_recipient check (
        (recipient_user_id is not null and recipient_role is null)
        or (recipient_user_id is null and recipient_role is not null)
      )
    );
  `);
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((error) => {
      console.error(error);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { migrate };

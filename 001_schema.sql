-- SkillSwap Campus schema + RLS. Run in Supabase SQL editor.
create table profiles(
  id uuid primary key references auth.users on delete cascade,
  full_name text not null, institution text, department text, year text, bio text,
  avatar_url text, availability text, is_admin boolean not null default false,
  created_at timestamptz default now(), updated_at timestamptz default now());
create table skills(
  id uuid primary key default gen_random_uuid(), name text not null,
  category text not null, skill_type text not null default 'technical' check (skill_type in ('technical','language')),
  created_at timestamptz default now());
create unique index skills_name_uq on skills(lower(trim(name)));
create table user_skills(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  skill_id uuid not null references skills on delete restrict,
  direction text not null check (direction in ('teach','learn')),
  proficiency text check (proficiency in ('Beginner','Intermediate','Advanced')),
  description text, unique(user_id, skill_id, direction));
create index on user_skills(user_id); create index on user_skills(skill_id);
create table exchange_requests(
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles on delete cascade,
  receiver_id uuid not null references profiles on delete cascade,
  teach_skill_id uuid not null references skills, learn_skill_id uuid not null references skills,
  message text, mode text not null check (mode in ('Online','In person')), preferred_time text,
  status text not null default 'Pending' check (status in ('Pending','Accepted','Declined','Cancelled','Completed')),
  created_at timestamptz default now(), updated_at timestamptz default now(),
  check (sender_id <> receiver_id));
create unique index one_active_request on exchange_requests(sender_id,receiver_id,teach_skill_id,learn_skill_id)
  where status in ('Pending','Accepted');
create table sessions(
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references exchange_requests on delete cascade,
  scheduled_at timestamptz, mode text, notes text,
  sender_completed boolean default false, receiver_completed boolean default false,
  created_at timestamptz default now());
create table feedback(
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references exchange_requests on delete cascade,
  reviewer_id uuid not null references profiles, reviewee_id uuid not null references profiles,
  rating int not null check (rating between 1 and 5), review text,
  created_at timestamptz default now(), unique(request_id, reviewer_id));
create table notifications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  type text not null, title text not null, body text,
  related_request_id uuid references exchange_requests on delete set null,
  is_read boolean default false, created_at timestamptz default now());
create table reports(
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles, reported_user_id uuid not null references profiles,
  reason text not null, details text, status text default 'Open', created_at timestamptz default now());

-- helper: admin check (security definer avoids RLS recursion)
create function is_admin() returns boolean language sql security definer stable as
$$ select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;

-- auto-create profile on sign up (is_admin is never taken from user input)
create function handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into profiles(id, full_name, institution, department, year)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name','Student'),
    new.raw_user_meta_data->>'institution', new.raw_user_meta_data->>'department', new.raw_user_meta_data->>'year');
  return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- server-side request rules: only receiver accepts/declines, only sender cancels, immutable fields
create function guard_request_update() returns trigger language plpgsql as $$
begin
  if new.sender_id<>old.sender_id or new.receiver_id<>old.receiver_id
     or new.teach_skill_id<>old.teach_skill_id or new.learn_skill_id<>old.learn_skill_id then
    raise exception 'Immutable fields'; end if;
  if new.status<>old.status then
    if old.status='Pending' and new.status in ('Accepted','Declined') and auth.uid()=old.receiver_id then null;
    elsif old.status='Pending' and new.status='Cancelled' and auth.uid()=old.sender_id then null;
    elsif old.status='Accepted' and new.status='Completed' and exists
      (select 1 from sessions s where s.request_id=old.id and s.sender_completed and s.receiver_completed) then null;
    else raise exception 'Status change not allowed'; end if;
  end if;
  new.updated_at=now(); return new; end $$;
create trigger guard_req before update on exchange_requests for each row execute function guard_request_update();

-- notify receiver of new requests, sender of decisions
create function notify_request() returns trigger language plpgsql security definer as $$
begin
  if tg_op='INSERT' then
    insert into notifications(user_id,type,title,related_request_id) values (new.receiver_id,'request','New exchange request',new.id);
  elsif new.status<>old.status and new.status in ('Accepted','Declined') then
    insert into notifications(user_id,type,title,related_request_id) values (new.sender_id,'request','Your request was '||lower(new.status),new.id);
  end if; return new; end $$;
create trigger notify_req after insert or update on exchange_requests for each row execute function notify_request();

-- feedback only for completed exchanges, by participants, about the other participant
create function guard_feedback() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from exchange_requests r where r.id=new.request_id and r.status='Completed'
    and ((r.sender_id=new.reviewer_id and r.receiver_id=new.reviewee_id) or (r.receiver_id=new.reviewer_id and r.sender_id=new.reviewee_id)))
  then raise exception 'Feedback not allowed'; end if; return new; end $$;
create trigger guard_fb before insert on feedback for each row execute function guard_feedback();

-- RLS
alter table profiles enable row level security; alter table skills enable row level security;
alter table user_skills enable row level security; alter table exchange_requests enable row level security;
alter table sessions enable row level security; alter table feedback enable row level security;
alter table notifications enable row level security; alter table reports enable row level security;

create policy prof_read on profiles for select to authenticated using (true); -- no email/phone stored here
create policy prof_upd on profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid() and is_admin=(select is_admin from profiles where id=auth.uid()));
create policy skills_read on skills for select to authenticated using (true);
create policy skills_ins on skills for insert to authenticated with check (true);
create policy us_read on user_skills for select to authenticated using (true);
create policy us_write on user_skills for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy req_read on exchange_requests for select to authenticated using (auth.uid() in (sender_id,receiver_id));
create policy req_ins on exchange_requests for insert to authenticated with check (sender_id=auth.uid() and status='Pending');
create policy req_upd on exchange_requests for update to authenticated using (auth.uid() in (sender_id,receiver_id));
create policy ses_all on sessions for all to authenticated
  using (exists(select 1 from exchange_requests r where r.id=request_id and auth.uid() in (r.sender_id,r.receiver_id)))
  with check (exists(select 1 from exchange_requests r where r.id=request_id and r.status in ('Accepted','Completed') and auth.uid() in (r.sender_id,r.receiver_id)));
create policy fb_read on feedback for select to authenticated using (true);
create policy fb_ins on feedback for insert to authenticated with check (reviewer_id=auth.uid());
create policy nt_read on notifications for select to authenticated using (user_id=auth.uid());
create policy nt_upd on notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy rep_ins on reports for insert to authenticated with check (reporter_id=auth.uid());
create policy rep_read on reports for select to authenticated using (reporter_id=auth.uid() or is_admin());
create policy rep_upd on reports for update to authenticated using (is_admin());
-- Make an admin manually: update profiles set is_admin=true where id='<user uuid>';

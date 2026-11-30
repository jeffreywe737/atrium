-- Row-level security: every table is closed by default; these policies open exactly what each user needs.
-- auth.uid() is the signed-in user's id (Supabase Auth).

create function is_admin() returns boolean language sql stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

alter table profiles enable row level security;
alter table agencies enable row level security;
alter table listings enable row level security;
alter table listing_media enable row level security;
alter table price_history enable row level security;
alter table verifications enable row level security;
alter table tours enable row level security;
alter table tour_rooms enable row level security;
alter table availability enable row level security;
alter table meetings enable row level security;
alter table meeting_participants enable row level security;
alter table favorites enable row level security;
alter table collections enable row level security;
alter table collection_members enable row level security;
alter table collection_items enable row level security;
alter table saved_searches enable row level security;
alter table threads enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;
alter table notifications enable row level security;

-- Public directory data
create policy "profiles readable" on profiles for select using (true);
create policy "own profile" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "agencies readable" on agencies for select using (true);

-- Listings: anyone sees published ones; advertisers manage their own; admins everything
create policy "published listings" on listings for select using (status <> 'draft' or advertiser_id = auth.uid() or is_admin());
create policy "create own listing" on listings for insert with check (advertiser_id = auth.uid());
create policy "edit own listing" on listings for update using (advertiser_id = auth.uid() or is_admin()) with check (advertiser_id = auth.uid() or is_admin());
create policy "delete own listing" on listings for delete using (advertiser_id = auth.uid() or is_admin());

create policy "media readable" on listing_media for select using (exists (select 1 from listings l where l.id = listing_id));
create policy "media by owner" on listing_media for all using (exists (select 1 from listings l where l.id = listing_id and l.advertiser_id = auth.uid()));
create policy "price history readable" on price_history for select using (exists (select 1 from listings l where l.id = listing_id));
create policy "verifications readable" on verifications for select using (exists (select 1 from listings l where l.id = listing_id));
create policy "verifications by admins" on verifications for all using (is_admin()) with check (is_admin());
create policy "tours readable" on tours for select using (exists (select 1 from listings l where l.id = listing_id));
create policy "tours by owner" on tours for all using (exists (select 1 from listings l where l.id = listing_id and l.advertiser_id = auth.uid()));
create policy "tour rooms readable" on tour_rooms for select using (exists (select 1 from tours t where t.id = tour_id));
create policy "tour rooms by owner" on tour_rooms for all using (exists (select 1 from tours t join listings l on l.id = t.listing_id where t.id = tour_id and l.advertiser_id = auth.uid()));

-- Agent hours are public (needed to show free slots); agents edit their own
create policy "availability readable" on availability for select using (true);
create policy "own availability" on availability for all using (agent_id = auth.uid()) with check (agent_id = auth.uid());

-- Meetings: only the buyer and the agent see them; the buyer books for themselves
create policy "meeting parties read" on meetings for select using (buyer_id = auth.uid() or agent_id = auth.uid() or is_admin());
create policy "buyer books" on meetings for insert with check (buyer_id = auth.uid());
create policy "parties update" on meetings for update using (buyer_id = auth.uid() or agent_id = auth.uid());
create policy "participants read" on meeting_participants for select using (exists (select 1 from meetings m where m.id = meeting_id and (m.buyer_id = auth.uid() or m.agent_id = auth.uid())));
create policy "buyer invites" on meeting_participants for insert with check (exists (select 1 from meetings m where m.id = meeting_id and m.buyer_id = auth.uid()));

-- Personal data
create policy "own favorites" on favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own searches" on saved_searches for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications" on notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Collections: owner and members
create function can_see_collection(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from collections c where c.id = cid and c.owner_id = auth.uid())
      or exists (select 1 from collection_members m where m.collection_id = cid and m.user_id = auth.uid())
$$;
create policy "collections visible" on collections for select using (can_see_collection(id));
create policy "collections owned" on collections for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "members visible" on collection_members for select using (can_see_collection(collection_id));
create policy "owner manages members" on collection_members for all using (exists (select 1 from collections c where c.id = collection_id and c.owner_id = auth.uid()));
create policy "items visible" on collection_items for select using (can_see_collection(collection_id));
create policy "members edit items" on collection_items for all using (can_see_collection(collection_id)) with check (can_see_collection(collection_id));

-- Messaging: only the two parties of a thread
create policy "thread parties" on threads for select using (buyer_id = auth.uid() or advertiser_id = auth.uid());
create policy "buyer opens thread" on threads for insert with check (buyer_id = auth.uid());
create policy "messages of my threads" on messages for select using (exists (select 1 from threads t where t.id = thread_id and (t.buyer_id = auth.uid() or t.advertiser_id = auth.uid())));
create policy "send in my threads" on messages for insert with check (sender_id = auth.uid() and exists (select 1 from threads t where t.id = thread_id and (t.buyer_id = auth.uid() or t.advertiser_id = auth.uid())));

-- Reports: reporters see their own; admins review all
create policy "file report" on reports for insert with check (reporter_id = auth.uid());
create policy "see own reports" on reports for select using (reporter_id = auth.uid() or is_admin());
create policy "admins review" on reports for update using (is_admin());

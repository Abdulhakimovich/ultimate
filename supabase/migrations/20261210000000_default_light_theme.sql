-- Migration: set default theme to 'light' for newly created profiles
alter table public.profiles
  alter column theme set default 'light';

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildJobAddressLabel,
  buildPartyAddressLabel,
  DEFAULT_SENDER,
  hasPrintableSender,
} from './dispatchPrint';
import { JobWorkRecord, PartyContact } from '../types/job';

const sampleJob: JobWorkRecord = {
  id: 'job_1',
  ownerId: 'local',
  date: '01-01-27',
  name: 'Ramesh',
  partyName: 'Patel Metals',
  material: 'grey',
  quantity: 4,
  machine: 'gtmax',
  weight: 125.5,
  dispatchDate: '04-01-27',
  dispatch: 'pending',
  notes: 'Urgent parcel',
  createdAtMs: 1,
  updatedAtMs: 1,
};

const sampleParty: PartyContact = {
  id: 'party_1',
  ownerId: 'local',
  partyName: 'Patel Metals',
  phone: '9876543210',
  address: 'Plot 12, GIDC Estate\nRajkot 360002',
  notes: 'Near Gate 2',
  createdAtMs: 1,
  updatedAtMs: 1,
};

test('buildJobAddressLabel uses matched party contact and distinct operator subtitle', () => {
  const label = buildJobAddressLabel(sampleJob, sampleParty);
  assert.equal(label.title, 'Patel Metals');
  assert.equal(label.subtitle, 'Ramesh');
  assert.equal(label.phone, '9876543210');
  assert.equal(label.address, 'Plot 12, GIDC Estate\nRajkot 360002');
  assert.equal(label.dispatchDate, '04-01-27');
  assert.equal(label.weight, 125.5);
});

test('buildJobAddressLabel omits duplicate subtitle and falls back to job name', () => {
  const noPartyJob: JobWorkRecord = { ...sampleJob, partyName: '' };
  const label = buildJobAddressLabel(noPartyJob, undefined);
  assert.equal(label.title, 'Ramesh');
  assert.equal(label.subtitle, undefined);
  assert.equal(label.phone, '');
  assert.equal(label.address, '');
});

test('buildPartyAddressLabel maps party fields cleanly', () => {
  const label = buildPartyAddressLabel(sampleParty);
  assert.equal(label.title, 'Patel Metals');
  assert.equal(label.phone, '9876543210');
  assert.equal(label.address, 'Plot 12, GIDC Estate\nRajkot 360002');
  assert.equal(label.notes, 'Near Gate 2');
});

test('hasPrintableSender detects empty vs populated sender info', () => {
  assert.equal(
    hasPrintableSender({ name: '   ', phone: '', address: '', email: '', website: '' }),
    false
  );
  assert.equal(
    hasPrintableSender({ name: 'My Workshop', phone: '', address: '', email: '', website: '' }),
    true
  );
  assert.equal(
    hasPrintableSender({ name: '', phone: '9999900000', address: '', email: '', website: '' }),
    true
  );
  assert.equal(hasPrintableSender(DEFAULT_SENDER), true);
});

test('DEFAULT_SENDER contains fixed Four Dots Technology details and FDT mark', () => {
  assert.equal(DEFAULT_SENDER.name, 'Four Dots Technology');
  assert.equal(DEFAULT_SENDER.phone, '9586912171');
  assert.equal(DEFAULT_SENDER.email, '');
  assert.equal(DEFAULT_SENDER.website, 'www.make3d.in');
  assert.equal(DEFAULT_SENDER.brandMark, 'FDT');
  assert.ok(DEFAULT_SENDER.note.includes('damage of 3d printed part'));
  assert.ok(DEFAULT_SENDER.note.includes('sales person'));
});

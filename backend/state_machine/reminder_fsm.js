// Deterministic State Machine for Maata Chalu Reminders & Spoken Replies

const REMINDER_STATES = {
  SCHEDULED: 'SCHEDULED',
  DISPATCHED: 'DISPATCHED',
  WAITING_FOR_REPLY: 'WAITING_FOR_REPLY',
  TAKEN: 'TAKEN',
  POSTPONED: 'POSTPONED',
  MISSED: 'MISSED',
  ESCALATED: 'ESCALATED',
  INQUIRY_ANSWERED: 'INQUIRY_ANSWERED'
};

const REMINDER_EVENTS = {
  TRIGGER_TIME: 'TRIGGER_TIME',
  AUDIO_DISPATCHED: 'AUDIO_DISPATCHED',
  REPLY_TAKEN: 'REPLY_TAKEN',
  REPLY_POSTPONE: 'REPLY_POSTPONE',
  TIMEOUT_WINDOW: 'TIMEOUT_WINDOW',
  EMERGENCY_SYMPTOM: 'EMERGENCY_SYMPTOM',
  FAMILY_QUESTION: 'FAMILY_QUESTION'
};

class ReminderStateMachine {
  constructor(reminderData, handlers = {}) {
    this.reminder = { ...reminderData };
    this.state = reminderData.status || REMINDER_STATES.SCHEDULED;
    this.history = [];
    this.handlers = handlers; // { onTaken, onPostpone, onMissed, onEscalate, onQuestion }
  }

  transition(event, payload = {}) {
    const fromState = this.state;
    let toState = fromState;
    let actionResult = null;

    switch (this.state) {
      case REMINDER_STATES.SCHEDULED:
        if (event === REMINDER_EVENTS.TRIGGER_TIME) {
          toState = REMINDER_STATES.DISPATCHED;
        }
        break;

      case REMINDER_STATES.DISPATCHED:
      case REMINDER_STATES.WAITING_FOR_REPLY:
        if (event === REMINDER_EVENTS.AUDIO_DISPATCHED) {
          toState = REMINDER_STATES.WAITING_FOR_REPLY;
        } else if (event === REMINDER_EVENTS.REPLY_TAKEN) {
          toState = REMINDER_STATES.TAKEN;
          this.reminder.resolved_at = new Date().toISOString();
          if (this.handlers.onTaken) {
            actionResult = this.handlers.onTaken(this.reminder, payload);
          }
        } else if (event === REMINDER_EVENTS.REPLY_POSTPONE) {
          toState = REMINDER_STATES.POSTPONED;
          this.reminder.resolved_at = new Date().toISOString();
          if (this.handlers.onPostpone) {
            actionResult = this.handlers.onPostpone(this.reminder, payload);
          }
        } else if (event === REMINDER_EVENTS.TIMEOUT_WINDOW) {
          toState = REMINDER_STATES.MISSED;
          this.reminder.resolved_at = new Date().toISOString();
          if (this.handlers.onMissed) {
            actionResult = this.handlers.onMissed(this.reminder, payload);
          }
        } else if (event === REMINDER_EVENTS.EMERGENCY_SYMPTOM) {
          toState = REMINDER_STATES.ESCALATED;
          this.reminder.resolved_at = new Date().toISOString();
          if (this.handlers.onEscalate) {
            actionResult = this.handlers.onEscalate(this.reminder, payload);
          }
        } else if (event === REMINDER_EVENTS.FAMILY_QUESTION) {
          toState = REMINDER_STATES.INQUIRY_ANSWERED;
          if (this.handlers.onQuestion) {
            actionResult = this.handlers.onQuestion(this.reminder, payload);
          }
        }
        break;

      default:
        // Terminal states can be reset if restarted
        if (event === REMINDER_EVENTS.TRIGGER_TIME) {
          toState = REMINDER_STATES.DISPATCHED;
        }
        break;
    }

    this.state = toState;
    this.reminder.status = toState;
    this.history.push({
      from: fromState,
      to: toState,
      event,
      timestamp: new Date().toISOString()
    });

    return {
      state: toState,
      previousState: fromState,
      actionResult
    };
  }
}

module.exports = {
  REMINDER_STATES,
  REMINDER_EVENTS,
  ReminderStateMachine
};

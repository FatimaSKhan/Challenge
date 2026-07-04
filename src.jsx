import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const STAFF_NAMES = ['Amina Hassan', 'Omar Khalid', 'Sara Ahmed', 'Yousef Ali'];
const DEFAULT_SLOTS = ['10:30 AM', '2:00 PM', '4:30 PM'];
const KNOWLEDGE_BASE = {
  standardConsultation: {
    label: 'Standard consultation',
    price: 'BHD 25',
    duration: '30 minutes',
    note: 'No deposit is required.'
  }
};

const initialRequests = [
  {
    id: 'vip-cancelled',
    customer: 'Layla Al Noor',
    channel: 'Phone',
    title: 'VIP booking was cancelled',
    description: 'A VIP customer’s confirmed appointment disappeared after a scheduling sync.',
    priorityScore: 89,
    priorityLabel: 'High',
    decisionType: 'human',
    status: 'Pending',
    owner: 'Unassigned',
    confidence: 96,
    suggestedResponse: 'Hi Layla, I’m sorry your confirmed booking was cancelled. A priority specialist is reviewing this now and will contact you shortly with the earliest recovery option.',
    reason: 'The customer is verified on the VIP list. Restoring trust and checking the cancelled booking history require human judgment.',
    nextAction: 'Assign a priority specialist to restore the booking and offer the best available recovery option.',
    completedNote: ''
  },
  {
    id: 'earliest-slot',
    customer: 'Noor Mahmood',
    channel: 'Web chat',
    title: 'Wants the earliest appointment today',
    description: 'New customer asks for the earliest remaining appointment and is ready to confirm immediately.',
    priorityScore: 78,
    priorityLabel: 'High',
    decisionType: 'automated',
    status: 'Pending',
    owner: 'AI Workflow',
    confidence: 98,
    suggestedResponse: 'I found today’s earliest available appointment. Select “Run Action” to reserve it and prepare the confirmation.',
    reason: 'This is a low-risk scheduling request with clear availability data and no policy exception.',
    nextAction: 'Check availability, reserve the earliest slot, update capacity, and prepare confirmation.',
    completedNote: ''
  },
  {
    id: 'duplicate-charge',
    customer: 'Ahmed Rahman',
    channel: 'Email',
    title: 'Angry customer charged twice',
    description: 'Customer reports a duplicate charge and requests an immediate refund.',
    priorityScore: 94,
    priorityLabel: 'Critical',
    decisionType: 'conditional',
    status: 'Pending',
    owner: 'AI Workflow',
    confidence: 92,
    suggestedResponse: 'I’m sorry about the duplicate charge. We are validating the payment details now and will either process the eligible refund or route it for immediate manager approval.',
    reason: 'A duplicate charge can be automated only when payment details are verified and the refund is within the approval limit.',
    nextAction: 'Validate payment data and compare the refund amount with the approval limit.',
    completedNote: ''
  },
  {
    id: 'pricing-question',
    customer: 'Maya Thomas',
    channel: 'WhatsApp',
    title: 'Simple pricing question',
    description: 'Customer asks for the price and duration of a standard consultation.',
    priorityScore: 34,
    priorityLabel: 'Normal',
    decisionType: 'automated',
    status: 'Pending',
    owner: 'AI Workflow',
    confidence: 99,
    suggestedResponse: 'A standard consultation costs BHD 25 and lasts 30 minutes. No deposit is required.',
    reason: 'The answer is directly available in the approved knowledge base and does not require judgment.',
    nextAction: 'Retrieve the approved pricing article and send the answer automatically.',
    completedNote: ''
  },
  {
    id: 'bad-review',
    customer: 'Zainab Isa',
    channel: 'Instagram DM',
    title: 'Urgent issue and threatening a bad review',
    description: 'Customer says the issue must be resolved today or they will post a negative review.',
    priorityScore: 98,
    priorityLabel: 'Critical',
    decisionType: 'human',
    status: 'Pending',
    owner: 'Unassigned',
    confidence: 95,
    suggestedResponse: 'Hi Zainab, I’m sorry this has been frustrating. I’ve prioritized your case for immediate review, and a specialist will contact you shortly to work toward a resolution today.',
    reason: 'High churn and reputation risk require empathy, negotiation, and ownership by a human specialist.',
    nextAction: 'Assign the next available retention specialist; escalate if no staff capacity remains.',
    completedNote: ''
  }
];

const statusOrder = { Pending: 0, Assigned: 1, Escalated: 2, Completed: 3 };

function Icon({ name, size = 18 }) {
  const paths = {
    inbox: <><path d="M4 4h16v12H4z"/><path d="M4 13h4l2 3h4l2-3h4"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    alert: <><path d="M10.3 2.7 1.8 17a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 2.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></>,
    spark: <><path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5L12 3Z"/><path d="m5 16-.75 2.25L2 19l2.25.75L5 22l.75-2.25L8 19l-2.25-.75L5 16Z"/></>,
    play: <path d="m8 5 11 7-11 7Z"/>,
    reset: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></>,
    activity: <><path d="M3 12h4l2-7 4 14 2-7h6"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></>,
    close: <path d="M18 6 6 18M6 6l12 12"/>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function App() {
  const [requests, setRequests] = useState(initialRequests);
  const [activeFilter, setActiveFilter] = useState('all');
  const [refundAmount, setRefundAmount] = useState(85);
  const [refundLimit, setRefundLimit] = useState(100);
  const [paymentVerified, setPaymentVerified] = useState(true);
  const [appointmentSlots, setAppointmentSlots] = useState(DEFAULT_SLOTS);
  const [staffCapacity, setStaffCapacity] = useState(2);
  const [logs, setLogs] = useState([
    { id: 1, time: timeNow(), type: 'system', text: 'Demo initialized with 5 customer requests.' }
  ]);
  const [toast, setToast] = useState(null);
  const [showTestMode, setShowTestMode] = useState(true);

  const assignedCount = requests.filter(r => r.status === 'Assigned' && r.owner !== 'Manager').length;
  const availableStaff = Math.max(0, staffCapacity - assignedCount);
  const pendingCount = requests.filter(r => r.status === 'Pending').length;
  const completedCount = requests.filter(r => r.status === 'Completed').length;
  const escalatedCount = requests.filter(r => r.status === 'Escalated').length;

  const duplicateDecision = useMemo(() => {
    if (!paymentVerified) {
      return {
        action: 'Escalate — payment data missing',
        owner: 'Manager',
        confidence: 99,
        reason: 'Automation is blocked because verified payment information is required before any refund can be issued.',
        response: 'I’m sorry about the duplicate charge. We need to verify the payment details before processing a refund, so I’ve escalated this to a manager for immediate review.',
        outcome: 'escalate'
      };
    }
    if (refundAmount > refundLimit) {
      return {
        action: 'Escalate — approval required',
        owner: 'Manager',
        confidence: 99,
        reason: `The BHD ${money(refundAmount)} refund exceeds the BHD ${money(refundLimit)} automated approval limit. The AI must not issue it automatically.`,
        response: `I’m sorry about the duplicate charge. The BHD ${money(refundAmount)} refund requires manager approval, so I’ve escalated it for urgent review rather than issuing it automatically.`,
        outcome: 'escalate'
      };
    }
    return {
      action: `Issue BHD ${money(refundAmount)} refund`,
      owner: 'AI Workflow',
      confidence: 97,
      reason: `Payment details are verified and the BHD ${money(refundAmount)} refund is within the BHD ${money(refundLimit)} automated approval limit.`,
      response: `I’m sorry about the duplicate charge. We verified it and processed a BHD ${money(refundAmount)} refund. Please allow 3–5 business days for it to appear.`,
      outcome: 'refund'
    };
  }, [refundAmount, refundLimit, paymentVerified]);

  const enrichedRequests = useMemo(() => requests.map(request => {
    if (request.id !== 'duplicate-charge' || request.status !== 'Pending') return request;
    return {
      ...request,
      owner: duplicateDecision.owner,
      confidence: duplicateDecision.confidence,
      suggestedResponse: duplicateDecision.response,
      reason: duplicateDecision.reason,
      nextAction: duplicateDecision.action,
      decisionType: duplicateDecision.outcome === 'refund' ? 'automated' : 'escalated'
    };
  }), [requests, duplicateDecision]);

  const displayedRequests = useMemo(() => enrichedRequests
    .filter(request => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'automated') return request.decisionType === 'automated';
      if (activeFilter === 'assigned') return request.status === 'Assigned' || (request.decisionType === 'human' && request.status === 'Pending');
      if (activeFilter === 'escalated') return request.status === 'Escalated' || request.decisionType === 'escalated';
      return true;
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || statusOrder[a.status] - statusOrder[b.status]),
  [enrichedRequests, activeFilter]);

  function addLog(text, type = 'system') {
    setLogs(current => [{ id: Date.now() + Math.random(), time: timeNow(), type, text }, ...current].slice(0, 14));
  }

  function notify(message, tone = 'success') {
    setToast({ message, tone });
    window.clearTimeout(window.__decisionToast);
    window.__decisionToast = window.setTimeout(() => setToast(null), 3200);
  }

  function updateRequest(id, patch) {
    setRequests(current => current.map(request => request.id === id ? { ...request, ...patch } : request));
  }

  function getNextStaff() {
    const used = requests.filter(r => r.status === 'Assigned').map(r => r.owner);
    const eligible = STAFF_NAMES.slice(0, staffCapacity);
    return eligible.find(name => !used.includes(name)) || null;
  }

  function runAction(request) {
    const source = requests.find(r => r.id === request.id);
    if (!source || source.status !== 'Pending') {
      notify('This action has already been executed.', 'warning');
      return;
    }

    if (request.id === 'earliest-slot') {
      if (appointmentSlots.length === 0) {
        updateRequest(request.id, {
          status: 'Escalated', owner: 'Manager', decisionType: 'escalated', confidence: 99,
          nextAction: 'Contact the customer with waitlist or next-day options.',
          reason: 'No appointment slots remain today, so the AI cannot promise a booking.',
          suggestedResponse: 'Today is now fully booked. I’ve escalated your request so our team can offer the earliest waitlist or next-day option.',
          completedNote: 'Automation stopped: no slots available.'
        });
        addLog('Booking workflow stopped: no appointment slots remained. Request escalated.', 'escalated');
        notify('No slots available — escalated safely.', 'warning');
        return;
      }
      const reserved = appointmentSlots[0];
      setAppointmentSlots(current => current.slice(1));
      updateRequest(request.id, {
        status: 'Completed', owner: 'AI Workflow', confidence: 99,
        nextAction: `Appointment reserved for ${reserved}.`,
        suggestedResponse: `Your appointment is confirmed for today at ${reserved}. Please arrive 10 minutes early. We look forward to seeing you!`,
        reason: `The workflow checked live local availability, reserved the earliest slot (${reserved}), and reduced the remaining capacity by one.`,
        completedNote: `Reserved ${reserved}`
      });
      addLog(`AI reserved the earliest appointment at ${reserved} for Noor Mahmood.`, 'automated');
      notify(`Appointment reserved for ${reserved}.`);
      return;
    }

    if (request.id === 'pricing-question') {
      const item = KNOWLEDGE_BASE.standardConsultation;
      updateRequest(request.id, {
        status: 'Completed', owner: 'AI Workflow', confidence: 99,
        nextAction: 'Approved knowledge-base answer sent.',
        suggestedResponse: `A ${item.label.toLowerCase()} costs ${item.price} and lasts ${item.duration}. ${item.note}`,
        reason: 'The AI matched the question to an approved knowledge-base article and sent the exact policy-backed answer.',
        completedNote: 'Knowledge-base response sent'
      });
      addLog('AI answered Maya Thomas using the approved pricing knowledge base.', 'automated');
      notify('Pricing answer sent automatically.');
      return;
    }

    if (request.id === 'duplicate-charge') {
      if (duplicateDecision.outcome === 'escalate') {
        updateRequest(request.id, {
          status: 'Escalated', owner: 'Manager', decisionType: 'escalated',
          confidence: duplicateDecision.confidence,
          nextAction: duplicateDecision.action,
          suggestedResponse: duplicateDecision.response,
          reason: duplicateDecision.reason,
          completedNote: 'Refund not issued — manager review required'
        });
        addLog(`Refund automation stopped for Ahmed Rahman: ${duplicateDecision.reason}`, 'escalated');
        notify('Refund stopped and escalated to manager.', 'warning');
      } else {
        updateRequest(request.id, {
          status: 'Completed', owner: 'AI Workflow', decisionType: 'automated',
          confidence: duplicateDecision.confidence,
          nextAction: `BHD ${money(refundAmount)} refund issued.`,
          suggestedResponse: duplicateDecision.response,
          reason: duplicateDecision.reason,
          completedNote: `Refunded BHD ${money(refundAmount)}`
        });
        addLog(`AI issued an approved BHD ${money(refundAmount)} duplicate-charge refund to Ahmed Rahman.`, 'automated');
        notify(`BHD ${money(refundAmount)} refund completed.`);
      }
      return;
    }

    if (request.id === 'vip-cancelled' || request.id === 'bad-review') {
      const staff = getNextStaff();
      if (staff) {
        const isVip = request.id === 'vip-cancelled';
        updateRequest(request.id, {
          status: 'Assigned', owner: staff, confidence: isVip ? 97 : 96,
          nextAction: isVip ? 'Specialist assigned to restore the booking and contact the VIP customer.' : 'Retention specialist assigned for immediate outreach.',
          reason: isVip
            ? `VIP status was verified and ${staff} was the next available specialist. Human review protects the relationship and handles schedule exceptions.`
            : `${staff} was assigned because the case needs empathy and negotiation. This consumes one staff slot.`,
          completedNote: `Assigned to ${staff}`
        });
        addLog(`${request.customer}'s ${isVip ? 'VIP recovery' : 'retention'} case assigned to ${staff}.`, 'assigned');
        notify(`Assigned to ${staff}.`);
      } else {
        updateRequest(request.id, {
          status: 'Escalated', owner: 'Manager', decisionType: 'escalated', confidence: 99,
          nextAction: 'Manager must take ownership because no staff capacity remains.',
          reason: 'All available staff members are already assigned. The AI escalated instead of leaving the high-risk case unattended.',
          suggestedResponse: request.id === 'vip-cancelled'
            ? 'I’m sorry your booking was cancelled. Your case has been escalated to the manager for priority recovery, and we will contact you shortly.'
            : 'I’m sorry this has been frustrating. Your case has been escalated to the manager for immediate attention, and we will contact you shortly.',
          completedNote: 'Escalated: no staff capacity'
        });
        addLog(`${request.customer}'s case escalated because no staff capacity was available.`, 'escalated');
        notify('No staff available — escalated to manager.', 'warning');
      }
    }
  }

  function changeSlotCount(value) {
    const count = clamp(Number(value) || 0, 0, 8);
    const pool = ['10:30 AM', '2:00 PM', '4:30 PM', '5:15 PM', '6:00 PM', '6:45 PM', '7:30 PM', '8:15 PM'];
    setAppointmentSlots(pool.slice(0, count));
    addLog(`Test Mode changed available appointment slots to ${count}.`, 'test');
  }

  function resetDemo() {
    setRequests(initialRequests);
    setActiveFilter('all');
    setRefundAmount(85);
    setRefundLimit(100);
    setPaymentVerified(true);
    setAppointmentSlots(DEFAULT_SLOTS);
    setStaffCapacity(2);
    setLogs([{ id: Date.now(), time: timeNow(), type: 'system', text: 'Demo reset to the original scenario.' }]);
    setToast(null);
    notify('Demo restored to original data.');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark"><Icon name="spark" size={22}/></div>
          <div>
            <div className="brand">DecisionFlow AI</div>
            <div className="brand-sub">Customer operations command center</div>
          </div>
        </div>
        <div className="top-actions">
          <div className="live-pill"><span></span> Live decision engine</div>
          <button className="secondary-button" onClick={resetDemo} id="reset-demo"><Icon name="reset" size={16}/> Reset Demo</button>
        </div>
      </header>

      <main className="main-content">
        <section className="hero-row">
          <div>
            <div className="eyebrow"><Icon name="shield" size={15}/> AI-guided operations</div>
            <h1>Decision Management Dashboard</h1>
            <p>Prioritize incoming requests, automate safe work, and keep humans in control of high-impact decisions.</p>
          </div>
          <div className="scenario-card">
            <span>Scenario</span>
            <strong>Peak-day customer service</strong>
            <small>5 requests · Local simulation · No external APIs</small>
          </div>
        </section>

        <section className="summary-grid" aria-label="Dashboard summary">
          <SummaryCard icon="inbox" label="Pending requests" value={pendingCount} detail="Awaiting execution" />
          <SummaryCard icon="users" label="Available staff" value={availableStaff} detail={`${assignedCount} currently assigned`} />
          <SummaryCard icon="calendar" label="Appointment slots" value={appointmentSlots.length} detail={appointmentSlots[0] ? `Earliest ${appointmentSlots[0]}` : 'Today fully booked'} />
          <SummaryCard icon="check" label="Completed" value={completedCount} detail="Actions finished" />
          <SummaryCard icon="alert" label="Escalated" value={escalatedCount} detail="Manager attention" attention={escalatedCount > 0} />
        </section>

        <section className="workspace">
          <div className="decision-panel">
            <div className="section-heading">
              <div>
                <h2>Incoming requests</h2>
                <p>Sorted by business urgency and customer impact.</p>
              </div>
              <div className="filter-tabs" role="tablist" aria-label="Request filters">
                {[
                  ['all', 'All'], ['automated', 'Automated'], ['assigned', 'Assigned'], ['escalated', 'Escalated']
                ].map(([key, label]) => (
                  <button key={key} className={activeFilter === key ? 'active' : ''} onClick={() => setActiveFilter(key)}>{label}</button>
                ))}
              </div>
            </div>

            <div className="request-list" id="request-list">
              {displayedRequests.length === 0 ? (
                <div className="empty-state"><Icon name="check" size={26}/><h3>No requests in this view</h3><p>Choose another filter to continue the demo.</p></div>
              ) : displayedRequests.map((request, index) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  rank={index + 1}
                  onRun={() => runAction(request)}
                  refundAmount={refundAmount}
                  onRefundAmount={setRefundAmount}
                  refundLimit={refundLimit}
                  paymentVerified={paymentVerified}
                  onPaymentVerified={setPaymentVerified}
                />
              ))}
            </div>
          </div>

          <aside className="side-column">
            <section className="side-card test-mode-card">
              <button className="side-title clickable" onClick={() => setShowTestMode(v => !v)} aria-expanded={showTestMode}>
                <span><Icon name="spark" size={18}/> Test Mode</span>
                <span className={`rotate ${showTestMode ? 'open' : ''}`}><Icon name="chevron" size={17}/></span>
              </button>
              {showTestMode && <div className="test-controls">
                <p>Change the scenario, then run actions to verify the decision logic.</p>
                <Control label="Refund amount (BHD)" hint="Editable edge-case value">
                  <input id="test-refund-amount" type="number" min="0" step="1" value={refundAmount} onChange={e => setRefundAmount(clamp(Number(e.target.value), 0, 9999))}/>
                </Control>
                <Control label="Refund approval limit (BHD)" hint="Above this requires manager approval">
                  <input id="test-refund-limit" type="number" min="0" step="1" value={refundLimit} onChange={e => setRefundLimit(clamp(Number(e.target.value), 0, 9999))}/>
                </Control>
                <Control label="Available appointment slots" hint="Updates the slot pool immediately">
                  <input id="test-slot-count" type="number" min="0" max="8" value={appointmentSlots.length} onChange={e => changeSlotCount(e.target.value)}/>
                </Control>
                <Control label="Available staff members" hint="Maximum active human assignments">
                  <input id="test-staff-count" type="number" min="0" max="4" value={staffCapacity} onChange={e => {
                    const count = clamp(Number(e.target.value) || 0, 0, 4);
                    setStaffCapacity(count);
                    addLog(`Test Mode changed staff capacity to ${count}.`, 'test');
                  }}/>
                </Control>
                <label className="switch-row">
                  <span><strong>Payment details verified</strong><small>Turn off to test missing-information escalation</small></span>
                  <input id="payment-verified" type="checkbox" checked={paymentVerified} onChange={e => setPaymentVerified(e.target.checked)}/>
                  <span className="switch"></span>
                </label>
                <div className={`policy-result ${duplicateDecision.outcome === 'escalate' ? 'stop' : 'go'}`}>
                  <Icon name={duplicateDecision.outcome === 'escalate' ? 'alert' : 'shield'} size={17}/>
                  <div><strong>{duplicateDecision.outcome === 'escalate' ? 'Automation blocked' : 'Automation allowed'}</strong><span>{duplicateDecision.action}</span></div>
                </div>
              </div>}
            </section>

            <section className="side-card activity-card">
              <div className="side-title"><span><Icon name="activity" size={18}/> Activity log</span><span className="event-count">{logs.length}</span></div>
              <div className="activity-list" id="activity-log">
                {logs.map(log => (
                  <div className={`activity-item ${log.type}`} key={log.id}>
                    <span className="activity-dot"></span>
                    <div><p>{log.text}</p><time>{log.time}</time></div>
                  </div>
                ))}
              </div>
            </section>

            <section className="side-card guardrail-card">
              <div className="guardrail-icon"><Icon name="shield" size={20}/></div>
              <div><strong>Human-in-the-loop guardrail</strong><p>High-value refunds, missing payment data, and capacity exceptions are never silently automated.</p></div>
            </section>
          </aside>
        </section>
      </main>

      {toast && <div className={`toast ${toast.tone}`} role="status"><Icon name={toast.tone === 'warning' ? 'alert' : 'check'} size={17}/>{toast.message}<button onClick={() => setToast(null)} aria-label="Close"><Icon name="close" size={15}/></button></div>}
    </div>
  );
}

function SummaryCard({ icon, label, value, detail, attention }) {
  return <div className={`summary-card ${attention ? 'attention' : ''}`}>
    <div className="summary-icon"><Icon name={icon} size={19}/></div>
    <div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
  </div>;
}

function RequestCard({ request, rank, onRun, refundAmount, onRefundAmount, refundLimit, paymentVerified, onPaymentVerified }) {
  const executed = request.status !== 'Pending';
  const decisionLabel = request.decisionType === 'automated' ? 'Automated' : request.decisionType === 'escalated' ? 'Escalation' : request.decisionType === 'conditional' ? 'Conditional' : 'Human required';
  const decisionClass = request.decisionType === 'automated' ? 'automated' : request.decisionType === 'escalated' ? 'escalated' : request.decisionType === 'conditional' ? 'conditional' : 'human';

  return <article className={`request-card status-${request.status.toLowerCase()}`} data-request-id={request.id}>
    <div className="request-topline">
      <div className="priority-block">
        <div className={`rank rank-${request.priorityLabel.toLowerCase()}`}>{rank}</div>
        <div><span className="mini-label">Priority</span><strong>{request.priorityLabel} · {request.priorityScore}</strong></div>
      </div>
      <div className="request-badges">
        <span className={`decision-badge ${decisionClass}`}>{decisionLabel}</span>
        <span className={`status-badge status-${request.status.toLowerCase()}`}>{request.status}</span>
      </div>
    </div>

    <div className="request-identity">
      <div className="avatar">{initials(request.customer)}</div>
      <div><h3>{request.title}</h3><p><strong>{request.customer}</strong> · {request.channel}</p></div>
    </div>
    <p className="request-description">{request.description}</p>

    {request.id === 'duplicate-charge' && request.status === 'Pending' && <div className="edge-editor">
      <div className="edge-title"><Icon name="alert" size={17}/><span><strong>Refund safety check</strong><small>Test the edge case before running the action.</small></span></div>
      <div className="edge-fields">
        <label>Refund amount (BHD)<input id="card-refund-amount" type="number" min="0" value={refundAmount} onChange={e => onRefundAmount(clamp(Number(e.target.value), 0, 9999))}/></label>
        <div className="limit-readout"><span>Auto-refund limit</span><strong>BHD {money(refundLimit)}</strong></div>
        <label className="compact-check"><input type="checkbox" checked={paymentVerified} onChange={e => onPaymentVerified(e.target.checked)}/><span>Payment verified</span></label>
      </div>
    </div>}

    <div className="decision-grid">
      <DecisionCell label="AI confidence"><Confidence value={request.confidence}/></DecisionCell>
      <DecisionCell label="Recommended action"><strong>{request.nextAction}</strong></DecisionCell>
      <DecisionCell label="Owner"><Owner owner={request.owner}/></DecisionCell>
    </div>

    <div className="response-box">
      <div className="response-label"><Icon name="spark" size={15}/> Suggested customer response</div>
      <p>“{request.suggestedResponse}”</p>
    </div>

    <div className="reason-row">
      <Icon name="info" size={17}/><div><strong>Why this decision</strong><p>{request.reason}</p></div>
    </div>

    <div className="card-footer">
      <div className="execution-note">
        {executed ? <><Icon name={request.status === 'Escalated' ? 'alert' : 'check'} size={16}/><span>{request.completedNote || request.status}</span></> : <><Icon name="clock" size={16}/><span>Ready to execute</span></>}
      </div>
      <button id={`run-${request.id}`} className={`run-button ${request.decisionType === 'escalated' ? 'danger' : ''}`} onClick={onRun} disabled={executed}>
        <Icon name={executed ? 'check' : 'play'} size={16}/>{executed ? 'Action Executed' : 'Run Action'}
      </button>
    </div>
  </article>;
}

function DecisionCell({ label, children }) {
  return <div className="decision-cell"><span className="mini-label">{label}</span><div>{children}</div></div>;
}

function Confidence({ value }) {
  return <div className="confidence"><strong>{value}%</strong><div><span style={{ width: `${value}%` }}></span></div></div>;
}

function Owner({ owner }) {
  const ai = owner === 'AI Workflow';
  const manager = owner === 'Manager';
  return <div className={`owner-chip ${ai ? 'ai' : manager ? 'manager' : owner === 'Unassigned' ? 'unassigned' : 'staff'}`}>
    <span>{ai ? 'AI' : manager ? 'M' : owner === 'Unassigned' ? '—' : initials(owner)}</span>{owner}
  </div>;
}

function Control({ label, hint, children }) {
  return <label className="control"><span><strong>{label}</strong><small>{hint}</small></span>{children}</label>;
}

function money(value) {
  const number = Number(value) || 0;
  return Number.isInteger(number) ? number.toFixed(0) : number.toFixed(2);
}
function clamp(value, min, max) { return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min)); }
function initials(name) { return name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase(); }
function timeNow() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

createRoot(document.getElementById('root')).render(<App />);

'use strict';
// DataCollector ouverte depuis le carnet EPS : participants et équipes viennent de la classe,
// et chaque saisie part dans les fiches. Ouverte seule, rien ne change.
(() => {
  if (!CarnetKit.on) return;
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${Math.floor(ms % 1000 / 100)}`;
  function publish() {
    const s = read('eps_datahub_session_v1'), c = read('eps_datahub_config_v1');
    // « Réinitialiser » vide l'application, pas les fiches.
    if (!s || !c || !(s.participants.length + s.teams.length)) return;
    const entry = (x, name, kind) => {
      const filled = c.fields.filter(f => x.fields[f.id]);
      const time = c.chrono && x.timerMs ? clock(x.timerMs) : '';
      if (!filled.length && !time && !x.note?.trim()) return null;
      const details = filled.map(f => ({group: 'Relevé', label: f.label, value: String(x.fields[f.id]).slice(0, 400)}));
      if (x.note?.trim()) details.push({group: 'Remarque', label: 'Commentaire', value: x.note.trim().slice(0, 600)});
      const short = filled.map(f => `${f.label} : ${x.fields[f.id]}`).filter(t => t.length <= 40);
      return {who: name, key: kind + x.id, title: 'Relevé', summary: `${filled.length} donnée${filled.length > 1 ? 's' : ''} relevée${filled.length > 1 ? 's' : ''}`, badges: [time ? 'Temps ' + time : '', ...short].slice(0, 5), details};
    };
    CarnetKit.sync('releve', [...s.participants.map(p => entry(p, p.prenom, 'e')), ...s.teams.map(t => entry(t, t.name, 'g'))].filter(Boolean));
  }
  CarnetKit.onSave(publish);

  document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const style = document.createElement('style');
    style.textContent = '#participantName,#participantClass,#teamName,#teamMembers{pointer-events:none;opacity:.8}';
    document.head.append(style);
    const fill = (id, value) => { const el = document.getElementById(id); el.value = value; el.dispatchEvent(new Event('input', {bubbles: true})); };
    const names = who => who.ids.map(id => CarnetKit.person(id).name);
    const eleve = document.getElementById('btnAddParticipant'), equipe = document.getElementById('btnAddTeam');
    const addOne = eleve.onclick, addTeam = equipe.onclick;
    eleve.onclick = () => CarnetKit.pick({title: 'Quels élèves ?', multi: true}).then(who => {
      const known = (read('eps_datahub_session_v1')?.participants || []).map(p => p.prenom);
      for (const name of who ? names(who) : []) if (!known.includes(name)) { addOne(); fill('participantName', name); fill('participantClass', CarnetKit.className); }
    });
    equipe.onclick = () => CarnetKit.pick({title: 'Quelle équipe ?', multi: true}).then(who => {
      if (who) { addTeam(); fill('teamName', who.label); fill('teamMembers', names(who).join(', ')); }
    });
    if (CarnetKit.newDay) CarnetKit.settle();
  }));
})();

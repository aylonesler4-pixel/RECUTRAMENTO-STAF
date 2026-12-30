const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json"
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
    if (!env.DISCORD_WEBHOOK_URL) return new Response(JSON.stringify({ error: "Not configured" }), { status: 500, headers: cors });

    try {
      const d = await request.json();
      const required = ["nome","idade","discord","tempo","exp","expdet","horas","regras","conflito","amigo","erro","motivo","qualidade","compromisso"];
      for (const key of required) {
        if (typeof d[key] !== "string" || !d[key].trim()) return new Response(JSON.stringify({ error: "Missing field" }), { status: 400, headers: cors });
      }
      if (!Array.isArray(d.horarios) || !d.horarios.length) return new Response(JSON.stringify({ error: "Missing availability" }), { status: 400, headers: cors });

      const safe = (v, max=900) => String(v || "Não informado").slice(0, max);
      const fields = [
        ["Nome / apelido", safe(d.nome,60), false],
        ["Idade", safe(d.idade,10), true],
        ["Discord", safe(d.discord,80), false],
        ["ID Discord", safe(d.id,30), true],
        ["Tempo no servidor", safe(d.tempo,80), false],
        ["Já foi STAFF?", safe(d.exp,30), true],
        ["Experiência", safe(d.expdet,700), false],
        ["Disponibilidade", safe(d.horarios.join(", "),100), false],
        ["Horas por dia", safe(d.horas,50), true],
        ["Conhece as regras?", safe(d.regras,50), true],
        ["Ferramentas", safe(d.ferramentas,700), false],
        ["Situação: discussão", safe(d.conflito), false],
        ["Amigo que quebra regra", safe(d.amigo), false],
        ["Punição injusta de STAFF", safe(d.erro), false],
        ["Por que escolher você?", safe(d.motivo,1000), false],
        ["Maior qualidade", safe(d.qualidade,600), false],
        ["Compromisso", safe(d.compromisso,100), false],
        ["Informações adicionais", safe(d.extra,700), false]
      ];
      const chunks = [];
      let current = [];
      let size = 0;
      for (const [name,value,inline] of fields) {
        const field = { name, value: value || "Não informado", inline };
        const n = field.name.length + field.value.length;
        if (size + n > 4800 && current.length) { chunks.push(current); current=[]; size=0; }
        current.push(field); size += n;
      }
      if (current.length) chunks.push(current);

      for (let i=0; i<chunks.length; i++) {
        const payload = {
          username: "Recrutamento STAFF | BRASIL : 100",
          embeds: [{
            title: i === 0 ? "👑 Nova candidatura STAFF" : "👑 Continuação da candidatura",
            description: i === 0 ? "Uma nova pessoa enviou o formulário de recrutamento." : "Respostas adicionais da mesma candidatura.",
            color: 16173137,
            fields: chunks[i],
            footer: { text: "BRASIL : 100 • Analise esta candidatura manualmente" },
            timestamp: new Date().toISOString()
          }]
        };
        const resp = await fetch(env.DISCORD_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!resp.ok) return new Response(JSON.stringify({ error: "Discord delivery failed" }), { status: 502, headers: cors });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: cors });
    } catch (e) {
      return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400, headers: cors });
    }
  }
};

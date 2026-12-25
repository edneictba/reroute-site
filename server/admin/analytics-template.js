const { renderAdminLayout } = require('./admin-layout');

const renderAdminAnalytics = () => renderAdminLayout({
  activeItem: 'analytics',
  title: 'Analytics',
  brandLabel: 'Admin Analytics',
  styles: ['/assets/admin/admin-analytics.css?v=20261226-commercial-intents'],
  scripts: ['/assets/admin/admin-analytics.js?v=20261226-commercial-intents', '/assets/admin/admin-app-analytics.js?v=20260921-app-monitoring'],
  content: `
    <section class="admin-intro">
      <div>
        <span class="admin-kicker">COMPORTAMENTO DA LANDING</span>
        <h1>Analytics</h1>
        <p>Entenda a jornada dos visitantes até a conclusão do cadastro.</p>
      </div>
      <label class="analytics-period">Período
        <select id="analyticsPeriod">
          <option value="7">7 dias</option>
          <option value="30" selected>30 dias</option>
          <option value="90">90 dias</option>
          <option value="365">12 meses</option>
        </select>
      </label>
      <label class="analytics-period">Site
        <select id="analyticsSite">
          <option value="all" selected>Oficial + lançamento</option>
          <option value="launch">Site de lançamento (/lancamento)</option>
          <option value="official">Site oficial</option>
        </select>
      </label>
      <label class="analytics-period">Audiência
        <select id="analyticsAudience">
          <option value="commercial" selected>Comercial (reais + indeterminados)</option>
          <option value="real">Somente visitantes reais</option>
          <option value="indeterminate">Somente indeterminados</option>
          <option value="internal">Somente acessos internos</option>
          <option value="automated">Somente testes e robôs</option>
          <option value="all">Tudo (sem filtro)</option>
        </select>
      </label>
    </section>

    <div id="analyticsStatus" class="table-status" role="status" aria-live="polite">Carregando métricas…</div>

    <section class="admin-card analytics-diagnosis" aria-labelledby="journeyDiagnosisTitle">
      <div class="card-heading">
        <div><span class="admin-kicker">RESUMO EXECUTIVO</span><h2 id="journeyDiagnosisTitle">Diagnóstico da Jornada</h2></div>
      </div>
      <div class="analytics-diagnosis-metrics">
        <div><span>Visitantes</span><strong id="diagnosisVisitors">—</strong></div>
        <div><span>Cadastros</span><strong id="diagnosisRegistrations">—</strong></div>
        <div><span>Conversão</span><strong id="diagnosisConversion">—</strong></div>
      </div>
      <p class="analytics-diagnosis-message" id="diagnosisMessage">Analisando a jornada dos visitantes…</p>
    </section>

    <section class="metric-grid" aria-label="Resumo de Analytics">
      <article class="metric-card"><span>Visitas</span><strong id="metricVisits">—</strong></article>
      <article class="metric-card"><span>Visitantes únicos</span><strong id="metricVisitors">—</strong></article>
      <article class="metric-card"><span>Sessões</span><strong id="metricSessions">—</strong></article>
      <article class="metric-card"><span>Intenção (clicaram em CTA de cadastro)</span><strong id="metricIntent">—</strong></article>
      <article class="metric-card"><span>Total de cadastros</span><strong id="metricTotalRegistrations">—</strong></article>
      <article class="metric-card"><span>Cadastros concluídos (confirmados)</span><strong id="metricSubmits">—</strong></article>
      <article class="metric-card"><span>Taxa de conversão</span><strong id="metricConversion">—</strong></article>
    </section>

    <section class="analytics-grid">
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">CONVERSÃO</span><h2>Funil de cadastro</h2></div></div>
        <div class="analytics-list analytics-funnel" id="funnelList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">CONVERSÃO</span><h2>Taxas: intenção × conversão concluída</h2></div></div>
        <div class="analytics-list" id="rateList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">AQUISIÇÃO</span><h2>Origem do tráfego</h2></div></div>
        <div class="analytics-list" id="trafficList"></div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">CONVERSÃO</span><h2>Origem × Conversão</h2></div></div>
        <div class="analytics-table-wrap">
          <table class="analytics-table">
            <thead><tr><th>Origem</th><th>Visitas</th><th>Cadastros</th><th>Conversão</th></tr></thead>
            <tbody id="originConversionList"></tbody>
          </table>
        </div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">TECNOLOGIA</span><h2>Dispositivos</h2></div></div>
        <div class="analytics-list" id="deviceList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">TECNOLOGIA</span><h2>Sistema Operacional</h2></div></div>
        <div class="analytics-list" id="operatingSystemList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">TECNOLOGIA</span><h2>Navegadores</h2></div></div>
        <div class="analytics-list" id="browserList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">AUDIÊNCIA</span><h2>Visitantes</h2></div></div>
        <div class="analytics-list" id="visitorTypeList"></div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">DISTRIBUIÇÃO</span><h2>Horário das visitas</h2></div></div>
        <div class="analytics-hourly" id="hourlyVisitorsList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">PROFUNDIDADE</span><h2>Scroll da página</h2></div></div>
        <div class="analytics-list" id="scrollJourneyList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">INTERAÇÃO</span><h2>Cliques nos CTAs</h2></div></div>
        <div class="analytics-list" id="ctaClickList"></div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">VELOCIDADE DA JORNADA</span><h2>Tempo médio</h2></div></div>
        <div class="analytics-time-grid">
          <div><span>Na página</span><strong id="averagePageTime">—</strong></div>
          <div><span>Até abrir o formulário</span><strong id="averageFormOpenTime">—</strong></div>
          <div><span>Até concluir o cadastro</span><strong id="averageRegistrationTime">—</strong></div>
        </div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">COMPARATIVO</span><h2>Site oficial × site de lançamento</h2></div></div>
        <div class="analytics-table-wrap">
          <table class="analytics-table">
            <thead><tr><th>Site</th><th>Visitantes</th><th>Sessões</th><th>Visitas</th><th>Intenção (CTA)</th><th>Taxa de intenção</th><th>Checkout e-book</th><th>Form. visto</th><th>Preench. iniciado</th><th>Envio tentado</th><th>Cadastros concluídos</th><th>Conversão</th><th>Vídeos iniciados</th></tr></thead>
            <tbody id="siteComparisonList"></tbody>
          </table>
        </div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">AQUISIÇÃO</span><h2>Campanhas (UTM)</h2></div></div>
        <div class="analytics-table-wrap">
          <table class="analytics-table">
            <thead><tr><th>Campanha · origem / mídia</th><th>Visitas</th><th>Visitantes</th><th>Cadastros</th></tr></thead>
            <tbody id="campaignTableList"></tbody>
          </table>
        </div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">NAVEGAÇÃO</span><h2>Desempenho das páginas</h2></div></div>
        <div class="analytics-table-wrap">
          <table class="analytics-table">
            <thead><tr><th>Página</th><th>Visitas</th><th>Visitantes</th><th>Sessões</th><th>Tempo médio</th><th>Rolou ≥ 75%</th><th>Cliques em CTA</th><th>Cadastros</th></tr></thead>
            <tbody id="pageTableList"></tbody>
          </table>
        </div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">CONVERSÃO</span><h2>Formulário de cadastro</h2></div></div>
        <div class="analytics-list" id="formList"></div>
        <h3>Intenções comerciais (cliques ≠ instalações, leads ou assinaturas)</h3>
        <div class="analytics-list" id="commercialIntentList"></div>
        <div class="analytics-list" id="commercialDestinationList"></div>
        <div class="analytics-list" id="commercialPositionList"></div>
      </article>
      <article class="admin-card analytics-card--wide">
        <div class="card-heading"><div><span class="admin-kicker">VÍDEOS</span><h2>Reprodução (visitantes únicos)</h2></div></div>
        <div class="analytics-table-wrap">
          <table class="analytics-table">
            <thead><tr><th>Vídeo · site</th><th>Início</th><th>25%</th><th>50%</th><th>75%</th><th>Conclusão</th><th>Retenção 50%</th><th>Retenção 75%</th><th>Taxa de conclusão</th></tr></thead>
            <tbody id="videoTableList"></tbody>
          </table>
        </div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">INTERAÇÃO</span><h2>Cliques por botão e área</h2></div></div>
        <div class="analytics-list" id="ctaDetailList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">QUALIDADE DOS DADOS</span><h2>Audiência: reais, internos, automatizados e indeterminados</h2></div></div>
        <div class="analytics-list" id="dataQualityList"></div>
      </article>
      <article class="admin-card">
        <div class="card-heading"><div><span class="admin-kicker">COMPORTAMENTO</span><h2>Eventos mais frequentes</h2></div></div>
        <div class="analytics-list" id="eventList"></div>
      </article>
    </section>

    <section class="admin-card" aria-labelledby="appAnalyticsTitle" style="margin-top:32px">
      <div class="card-heading">
        <div><span class="admin-kicker">APP</span><h2 id="appAnalyticsTitle">Uso</h2></div>
      </div>
      <div id="appAnalyticsStatus" class="table-status" role="status" aria-live="polite">Carregando comportamento do App no período selecionado…</div>
      <div class="metric-grid">
        <article class="metric-card"><span>Identidades ativas</span><strong id="appActiveUsers">—</strong></article>
        <article class="metric-card"><span>Identidades que acessaram o App</span><strong id="appUsers">—</strong></article>
        <article class="metric-card"><span>Eventos de login concluído</span><strong id="appLogins">—</strong></article>
        <article class="metric-card"><span>Eventos de onboarding concluído</span><strong id="appOnboardings">—</strong></article>
      </div>
      <div class="analytics-grid" style="margin-top:24px">
        <article class="admin-card"><div class="card-heading"><div><span class="admin-kicker">APP</span><h2>Telas mais acessadas</h2></div></div><div class="analytics-list" id="appScreens"></div></article>
        <article class="admin-card"><div class="card-heading"><div><span class="admin-kicker">APP</span><h2>Uso diário</h2></div></div><div class="analytics-list" id="appDaily"></div></article>
      </div>
    </section>

    <section class="admin-card" aria-labelledby="appUsersTitle" style="margin-top:24px">
      <div class="card-heading"><div><span class="admin-kicker">APP</span><h2 id="appUsersTitle">Usuários</h2></div></div>
      <div id="appUsersStatus" class="table-status" role="status" aria-live="polite">Carregando dados operacionais…</div>
      <div class="metric-grid">
        <article class="metric-card"><span>Contas cadastradas</span><strong id="supabaseRegisteredAccounts">—</strong></article>
        <article class="metric-card"><span>Novas contas</span><strong id="supabaseNewAccounts">—</strong></article>
        <article class="metric-card"><span>Perfis</span><strong id="supabaseProfiles">—</strong></article>
        <article class="metric-card"><span>Onboarding concluído</span><strong id="supabaseOnboardingCompleted">—</strong></article>
        <article class="metric-card"><span>Perfil pendente</span><strong id="supabasePendingProfiles">—</strong></article>
        <article class="metric-card"><span>Contas sem perfil</span><strong id="supabaseAccountsWithoutProfile">—</strong></article>
        <article class="metric-card"><span>Conclusão entre perfis</span><strong id="supabaseProfileCompletionRate">—</strong></article>
      </div>
    </section>

    <section class="admin-card" aria-labelledby="appJourneyTitle" style="margin-top:24px">
      <div class="card-heading"><div><span class="admin-kicker">APP</span><h2 id="appJourneyTitle">Jornada</h2></div></div>
      <div id="appJourneyStatus" class="table-status" role="status" aria-live="polite">Carregando jornada…</div>
      <div class="metric-grid">
        <article class="metric-card"><span>Usuários com check-in</span><strong id="supabaseCheckinUsers">—</strong></article>
        <article class="metric-card"><span>Check-ins</span><strong id="supabaseCheckins">—</strong></article>
        <article class="metric-card"><span>Usuários com dia fechado</span><strong id="supabaseCheckoutUsers">—</strong></article>
        <article class="metric-card"><span>Dias fechados</span><strong id="supabaseCheckouts">—</strong></article>
      </div>
    </section>

    <section class="admin-card" aria-labelledby="appStabilityTitle" style="margin-top:24px">
      <div class="card-heading"><div><span class="admin-kicker">APP</span><h2 id="appStabilityTitle">Estabilidade</h2></div></div>
      <div id="appStabilityStatus" class="table-status" role="status" aria-live="polite">Carregando estabilidade…</div>
      <div class="metric-grid"><article class="metric-card"><span>Issues não resolvidas</span><strong id="sentryUnresolved">—</strong></article></div>
      <div class="analytics-list" id="sentryIssues" style="margin-top:18px"></div>
    </section>`
});

module.exports = { renderAdminAnalytics };

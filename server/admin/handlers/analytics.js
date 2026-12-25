const { authenticateAdmin } = require('../admin-auth');
const { getAnalyticsDashboard } = require('../analytics-data');
const { genericError, json } = require('../admin-response');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return json(res, 405, genericError());
  }
  const session = await authenticateAdmin(req, res);
  if (!session) return json(res, 401, genericError());

  const data = await getAnalyticsDashboard({
    days: req.query?.days,
    site: req.query?.site,
    audience: req.query?.audience,
    includeExcluded: req.query?.includeExcluded
  });
  return data
    ? json(res, 200, { success: true, data })
    : json(res, 500, genericError());
};

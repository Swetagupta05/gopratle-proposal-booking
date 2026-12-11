const requirementService = require('../services/requirementService');

async function listRequirements(req, res, next) {
  try {
    const data = await requirementService.listRequirements(req.query);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function getRequirement(req, res, next) {
  try {
    const requirement = await requirementService.getRequirementById(req.params.id);
    return res.status(200).json({
      success: true,
      data: { requirement },
    });
  } catch (err) {
    return next(err);
  }
}

async function getRequirementProposals(req, res, next) {
  try {
    const data = await requirementService.findProposalsForRequirement(req.params.id);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function getRequirementHistory(req, res, next) {
  try {
    const data = await requirementService.getRequirementHistory(req.params.id);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listRequirements,
  getRequirement,
  getRequirementProposals,
  getRequirementHistory,
};

from flask import request

from redash import models
from redash.handlers.base import BaseResource, get_object_or_404
from redash.permissions import require_access, view_only


class DashboardUserDefaultsResource(BaseResource):
    def get(self, dashboard_id):
        dashboard = get_object_or_404(models.Dashboard.get_by_id_and_org, dashboard_id, self.current_org)
        require_access(dashboard, self.current_user, view_only)

        defaults = models.DashboardUserDefaults.get_by_dashboard_and_user(dashboard, self.current_user)

        if defaults:
            self.record_event(
                {
                    "action": "get_dashboard_user_defaults",
                    "object_id": dashboard.id,
                    "object_type": "dashboard",
                }
            )
            return defaults.to_dict()
        else:
            return {"parameters": {}}

    def post(self, dashboard_id):
        dashboard = get_object_or_404(models.Dashboard.get_by_id_and_org, dashboard_id, self.current_org)
        require_access(dashboard, self.current_user, view_only)

        parameters = request.get_json(force=True)
        if not isinstance(parameters, dict):
            parameters = {}

        defaults = models.DashboardUserDefaults.set_defaults(dashboard, self.current_user, parameters)

        self.record_event(
            {
                "action": "save_dashboard_user_defaults",
                "object_id": dashboard.id,
                "object_type": "dashboard",
            }
        )

        return defaults.to_dict()

    def delete(self, dashboard_id):
        dashboard = get_object_or_404(models.Dashboard.get_by_id_and_org, dashboard_id, self.current_org)
        require_access(dashboard, self.current_user, view_only)

        models.DashboardUserDefaults.clear_defaults(dashboard, self.current_user)

        self.record_event(
            {
                "action": "clear_dashboard_user_defaults",
                "object_id": dashboard.id,
                "object_type": "dashboard",
            }
        )

        return {"parameters": {}}

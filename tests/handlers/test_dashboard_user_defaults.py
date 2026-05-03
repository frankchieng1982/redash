from redash.models import DashboardUserDefaults, db
from tests import BaseTestCase


class TestDashboardUserDefaultsModel(BaseTestCase):
    def test_creates_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        defaults = DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US", "date": "2024-01-01"})

        self.assertEqual(defaults.dashboard_id, dashboard.id)
        self.assertEqual(defaults.user_id, user.id)
        self.assertEqual(defaults.parameters["region"], "US")
        self.assertEqual(defaults.parameters["date"], "2024-01-01")

    def test_updates_existing_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US"})
        defaults = DashboardUserDefaults.set_defaults(dashboard, user, {"region": "EU", "date": "2024-01-01"})

        self.assertEqual(defaults.parameters["region"], "EU")
        self.assertEqual(defaults.parameters["date"], "2024-01-01")

    def test_gets_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US"})
        defaults = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user)

        self.assertIsNotNone(defaults)
        self.assertEqual(defaults.parameters["region"], "US")

    def test_returns_none_when_no_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        defaults = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user)

        self.assertIsNone(defaults)

    def test_clears_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US"})
        DashboardUserDefaults.clear_defaults(dashboard, user)
        defaults = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user)

        self.assertIsNone(defaults)

    def test_different_users_have_different_defaults(self):
        dashboard = self.factory.create_dashboard()
        user1 = self.factory.user
        user2 = self.factory.create_user()

        DashboardUserDefaults.set_defaults(dashboard, user1, {"region": "US"})
        DashboardUserDefaults.set_defaults(dashboard, user2, {"region": "EU"})

        defaults1 = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user1)
        defaults2 = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user2)

        self.assertEqual(defaults1.parameters["region"], "US")
        self.assertEqual(defaults2.parameters["region"], "EU")


class TestDashboardUserDefaultsResourceGet(BaseTestCase):
    def test_returns_empty_parameters_when_no_defaults(self):
        dashboard = self.factory.create_dashboard()

        rv = self.make_request("get", "/api/dashboards/{}/defaults".format(dashboard.id))

        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json["parameters"], {})

    def test_returns_saved_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US", "date": "2024-01-01"})

        rv = self.make_request("get", "/api/dashboards/{}/defaults".format(dashboard.id))

        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json["parameters"]["region"], "US")
        self.assertEqual(rv.json["parameters"]["date"], "2024-01-01")

    def test_returns_404_for_nonexistent_dashboard(self):
        rv = self.make_request("get", "/api/dashboards/999999/defaults")

        self.assertEqual(rv.status_code, 404)


class TestDashboardUserDefaultsResourcePost(BaseTestCase):
    def test_saves_defaults(self):
        dashboard = self.factory.create_dashboard()

        rv = self.make_request(
            "post",
            "/api/dashboards/{}/defaults".format(dashboard.id),
            data={"region": "US", "date": "2024-01-01"},
        )

        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json["parameters"]["region"], "US")
        self.assertEqual(rv.json["parameters"]["date"], "2024-01-01")

        defaults = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, self.factory.user)
        self.assertIsNotNone(defaults)
        self.assertEqual(defaults.parameters["region"], "US")

    def test_updates_existing_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US"})

        rv = self.make_request(
            "post",
            "/api/dashboards/{}/defaults".format(dashboard.id),
            data={"region": "EU", "date": "2024-01-01"},
        )

        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json["parameters"]["region"], "EU")

        defaults = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user)
        self.assertEqual(defaults.parameters["region"], "EU")

    def test_returns_404_for_nonexistent_dashboard(self):
        rv = self.make_request(
            "post",
            "/api/dashboards/999999/defaults",
            data={"region": "US"},
        )

        self.assertEqual(rv.status_code, 404)


class TestDashboardUserDefaultsResourceDelete(BaseTestCase):
    def test_clears_defaults(self):
        dashboard = self.factory.create_dashboard()
        user = self.factory.user

        DashboardUserDefaults.set_defaults(dashboard, user, {"region": "US"})

        rv = self.make_request("delete", "/api/dashboards/{}/defaults".format(dashboard.id))

        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json["parameters"], {})

        defaults = DashboardUserDefaults.get_by_dashboard_and_user(dashboard, user)
        self.assertIsNone(defaults)

    def test_works_when_no_defaults_exist(self):
        dashboard = self.factory.create_dashboard()

        rv = self.make_request("delete", "/api/dashboards/{}/defaults".format(dashboard.id))

        self.assertEqual(rv.status_code, 200)
        self.assertEqual(rv.json["parameters"], {})

    def test_returns_404_for_nonexistent_dashboard(self):
        rv = self.make_request("delete", "/api/dashboards/999999/defaults")

        self.assertEqual(rv.status_code, 404)

import { Dashboard, Widget } from "./dashboard";
import location from "./location";
import { Query } from "./query";
import { createParameter } from "./parameters";

jest.mock("./location", () => ({
  search: {},
  setSearch: jest.fn(),
}));

function createMockWidget(options = {}) {
  const queryParams = options.parameters || [
    { name: "param1", title: "Param 1", type: "text", value: "widget-default" },
  ];

  const query = new Query({
    id: 1,
    query: "SELECT * FROM table WHERE param = {{param1}}",
    options: { parameters: queryParams },
  });

  return {
    id: options.id || 1,
    visualization: {
      id: 1,
      type: "table",
      query: query,
    },
    options: {
      position: {},
      parameterMappings: options.parameterMappings || {
        param1: { type: Widget.MappingType.DashboardLevel, mapTo: "region" },
      },
    },
    getQuery() {
      return query;
    },
    getQueryResult() {
      return null;
    },
    getParameterMappings() {
      return this.options.parameterMappings;
    },
  };
}

describe("Dashboard", () => {
  beforeEach(() => {
    location.search = {};
    jest.clearAllMocks();
  });

  describe("getParametersDefs", () => {
    describe("parameter priority", () => {
      it("should use system default when no user defaults or URL params", () => {
        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "widget-default" },
          ],
        });

        const dashboard = new Dashboard({
          id: 1,
          slug: "test-dashboard",
          widgets: [widget],
          options: {
            parameters: [
              { name: "region", title: "Region", type: "text", value: "system-default" },
            ],
          },
        });

        const params = dashboard.getParametersDefs({});

        expect(params).toHaveLength(1);
        expect(params[0].name).toBe("region");
        expect(params[0].value).toBe("system-default");
      });

      it("should use user default over system default", () => {
        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "widget-default" },
          ],
        });

        const dashboard = new Dashboard({
          id: 1,
          slug: "test-dashboard",
          widgets: [widget],
          options: {
            parameters: [
              { name: "region", title: "Region", type: "text", value: "system-default" },
            ],
          },
        });

        const userDefaults = { region: "user-default" };
        const params = dashboard.getParametersDefs(userDefaults);

        expect(params).toHaveLength(1);
        expect(params[0].name).toBe("region");
        expect(params[0].value).toBe("user-default");
      });

      it("should use URL param over user default", () => {
        location.search = { p_region: "url-param" };

        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "widget-default" },
          ],
        });

        const dashboard = new Dashboard({
          id: 1,
          slug: "test-dashboard",
          widgets: [widget],
          options: {
            parameters: [
              { name: "region", title: "Region", type: "text", value: "system-default" },
            ],
          },
        });

        const userDefaults = { region: "user-default" };
        const params = dashboard.getParametersDefs(userDefaults);

        expect(params).toHaveLength(1);
        expect(params[0].name).toBe("region");
        expect(params[0].value).toBe("url-param");
      });

      it("should use URL param over system default when no user defaults", () => {
        location.search = { p_region: "url-param" };

        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "widget-default" },
          ],
        });

        const dashboard = new Dashboard({
          id: 1,
          slug: "test-dashboard",
          widgets: [widget],
          options: {
            parameters: [
              { name: "region", title: "Region", type: "text", value: "system-default" },
            ],
          },
        });

        const params = dashboard.getParametersDefs({});

        expect(params).toHaveLength(1);
        expect(params[0].name).toBe("region");
        expect(params[0].value).toBe("url-param");
      });

      it("should handle multiple parameters with mixed sources", () => {
        location.search = { p_date: "2024-01-15" };

        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "widget-default" },
            { name: "param2", title: "Date", type: "text", value: "widget-date" },
            { name: "param3", title: "Status", type: "text", value: "widget-status" },
          ],
          parameterMappings: {
            param1: { type: Widget.MappingType.DashboardLevel, mapTo: "region" },
            param2: { type: Widget.MappingType.DashboardLevel, mapTo: "date" },
            param3: { type: Widget.MappingType.DashboardLevel, mapTo: "status" },
          },
        });

        const dashboard = new Dashboard({
          id: 1,
          slug: "test-dashboard",
          widgets: [widget],
          options: {
            parameters: [
              { name: "region", title: "Region", type: "text", value: "system-region" },
              { name: "date", title: "Date", type: "text", value: "system-date" },
              { name: "status", title: "Status", type: "text", value: "system-status" },
            ],
          },
        });

        const userDefaults = {
          region: "user-region",
          status: "user-status",
        };

        const params = dashboard.getParametersDefs(userDefaults);

        const regionParam = params.find((p) => p.name === "region");
        const dateParam = params.find((p) => p.name === "date");
        const statusParam = params.find((p) => p.name === "status");

        expect(regionParam.value).toBe("user-region");
        expect(dateParam.value).toBe("2024-01-15");
        expect(statusParam.value).toBe("user-status");
      });

      it("should not override URL param with user default", () => {
        location.search = { p_region: "url-param" };

        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "widget-default" },
          ],
        });

        const dashboard = new Dashboard({
          id: 1,
          slug: "test-dashboard",
          widgets: [widget],
          options: {
            parameters: [
              { name: "region", title: "Region", type: "text", value: "system-default" },
            ],
          },
        });

        const userDefaults = { region: "user-default" };
        const params = dashboard.getParametersDefs(userDefaults);

        expect(params[0].value).toBe("url-param");
      });
    });
  });
});

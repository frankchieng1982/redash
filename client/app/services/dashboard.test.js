import { Dashboard, Widget } from "./dashboard";
import location from "./location";
import { Query } from "./query";
import { createParameter } from "./parameters";
import Parameter from "./parameters/Parameter";

jest.mock("@redash/viz/lib", () => ({
  registeredVisualizations: {},
}));

jest.mock("./location", () => ({
  search: {},
  setSearch: jest.fn(),
}));

function createMockWidget(options = {}) {
  const queryParams = options.parameters || [
    { name: "param1", title: "Param 1", type: "text", value: "widget-default" },
  ];

  const query = new Query({
    id: options.queryId || 1,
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

describe("Dashboard Service", () => {
  beforeEach(() => {
    location.search = {};
    jest.clearAllMocks();
  });

  describe("clearParametersCache", () => {
    it("should clear $parameters cache from all widget queries", () => {
      const widget1 = createMockWidget({
        queryId: 1,
        parameters: [{ name: "param1", title: "Param 1", type: "text", value: "w1" }],
      });
      const widget2 = createMockWidget({
        queryId: 2,
        parameters: [{ name: "param1", title: "Param 1", type: "text", value: "w2" }],
      });

      const dashboard = new Dashboard({
        id: 1,
        slug: "test-dashboard",
        widgets: [widget1, widget2],
        options: { parameters: [] },
      });

      const query1 = widget1.getQuery();
      const query2 = widget2.getQuery();

      query1.getParametersDefs();
      query2.getParametersDefs();

      expect(query1.$parameters).not.toBeNull();
      expect(query2.$parameters).not.toBeNull();

      dashboard.clearParametersCache();

      expect(query1.$parameters).toBeNull();
      expect(query2.$parameters).toBeNull();
    });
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

    describe("parameter value synchronization via locals", () => {
      it("should synchronize global parameter value to local query parameters via locals", () => {
        const widget = createMockWidget({
          parameters: [
            { name: "param1", title: "Region", type: "text", value: "original-value" },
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

        const query = widget.getQuery();

        const globalParams = dashboard.getParametersDefs({ region: "user-value" });
        expect(globalParams).toHaveLength(1);
        expect(globalParams[0].locals).toHaveLength(1);

        const localParam = globalParams[0].locals[0];
        expect(localParam.value).toBe("user-value");

        const queryParams = query.getParametersDefs(false);
        const queryParam1 = queryParams.find((p) => p.name === "param1");
        expect(queryParam1.value).toBe("user-value");
      });
    });

    describe("cache reset behavior", () => {
      it("after clearing cache, getParametersDefs should reinitialize with system defaults", () => {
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

        const query = widget.getQuery();

        let params = dashboard.getParametersDefs({ region: "user-value" });
        expect(params[0].value).toBe("user-value");

        query.getParametersDefs(false);
        expect(query.$parameters).not.toBeNull();

        dashboard.clearParametersCache();
        expect(query.$parameters).toBeNull();

        params = dashboard.getParametersDefs({});
        expect(params[0].value).toBe("system-default");
      });
    });
  });
});

describe("Parameter Class Behavior", () => {
  describe("pending value handling", () => {
    it("should have hasPendingValue be false when pendingValue equals value", () => {
      const param = createParameter({ name: "test", title: "Test", type: "text", value: "initial" });

      expect(param.hasPendingValue).toBe(false);
    });

    it("should have hasPendingValue be true when pendingValue is different", () => {
      const param = createParameter({ name: "test", title: "Test", type: "text", value: "initial" });

      param.setPendingValue("new-value");

      expect(param.hasPendingValue).toBe(true);
      expect(param.pendingValue).toBe("new-value");
      expect(param.value).toBe("initial");
    });

    it("should applyPendingValue update value to pendingValue", () => {
      const param = createParameter({ name: "test", title: "Test", type: "text", value: "initial" });

      param.setPendingValue("new-value");
      expect(param.hasPendingValue).toBe(true);

      param.applyPendingValue();

      expect(param.hasPendingValue).toBe(false);
      expect(param.value).toBe("new-value");
    });

    it("should clearPendingValue reset pending state", () => {
      const param = createParameter({ name: "test", title: "Test", type: "text", value: "initial" });

      param.setPendingValue("new-value");
      expect(param.hasPendingValue).toBe(true);

      param.clearPendingValue();

      expect(param.hasPendingValue).toBe(false);
      expect(param.value).toBe("initial");
    });
  });

  describe("locals synchronization", () => {
    it("should updateLocals sync value to all local parameters", () => {
      const localParam1 = createParameter({ name: "param1", title: "Param 1", type: "text", value: "local1" });
      const localParam2 = createParameter({ name: "param2", title: "Param 2", type: "text", value: "local2" });

      const globalParam = createParameter({ name: "global", title: "Global", type: "text", value: "original" });
      globalParam.locals = [localParam1, localParam2];

      globalParam.setValue("new-value");

      expect(localParam1.value).toBe("new-value");
      expect(localParam2.value).toBe("new-value");
    });

    it("should setValue automatically call updateLocals", () => {
      const localParam = createParameter({ name: "local", title: "Local", type: "text", value: "old" });

      const globalParam = createParameter({ name: "global", title: "Global", type: "text", value: "original" });
      globalParam.locals = [localParam];

      globalParam.setValue("updated");

      expect(localParam.value).toBe("updated");
    });
  });
});

describe("Query Parameter Caching", () => {
  it("should cache Parameters instance in $parameters", () => {
    const query = new Query({
      id: 1,
      query: "SELECT * FROM table WHERE param = {{param1}}",
      options: {
        parameters: [{ name: "param1", title: "Param 1", type: "text", value: "test" }],
      },
    });

    expect(query.$parameters).toBeUndefined();

    const params1 = query.getParameters();
    expect(query.$parameters).not.toBeNull();

    const params2 = query.getParameters();
    expect(params1).toBe(params2);
  });

  it("should getParametersDefs reuse cached Parameters", () => {
    const query = new Query({
      id: 1,
      query: "SELECT * FROM table WHERE param = {{param1}}",
      options: {
        parameters: [{ name: "param1", title: "Param 1", type: "text", value: "test" }],
      },
    });

    const params1 = query.getParametersDefs();
    const cachedParams = query.$parameters;

    const params2 = query.getParametersDefs();

    expect(query.$parameters).toBe(cachedParams);
  });

  it("should clearing $parameters force reinitialization", () => {
    const query = new Query({
      id: 1,
      query: "SELECT * FROM table WHERE param = {{param1}}",
      options: {
        parameters: [{ name: "param1", title: "Param 1", type: "text", value: "original" }],
      },
    });

    const params1 = query.getParametersDefs();
    const originalCache = query.$parameters;

    query.$parameters = null;

    const params2 = query.getParametersDefs();

    expect(query.$parameters).not.toBe(originalCache);
  });
});

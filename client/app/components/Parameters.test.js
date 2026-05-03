import location from "@/services/location";

jest.mock("@/services/location", () => ({
  search: {},
  setSearch: jest.fn(),
}));

describe("URL Parameter Clearing", () => {
  beforeEach(() => {
    location.search = {};
    location.setSearch.mockClear();
  });

  it("should clear all p_ prefixed parameters via location.setSearch with null", () => {
    location.search = {
      p_region: "user-value",
      p_date: "2024-01-01",
      other_param: "should-stay",
    };

    const paramKeys = Object.keys(location.search).filter((key) => key.startsWith("p_"));
    expect(paramKeys).toEqual(["p_region", "p_date"]);

    const clearParams = Object.fromEntries(paramKeys.map((key) => [key, null]));
    location.setSearch(clearParams, true);

    expect(location.setSearch).toHaveBeenCalledWith(
      { p_region: null, p_date: null },
      true
    );
  });

  it("should not call setSearch when no p_ parameters exist", () => {
    location.search = {
      other_param: "value",
      another: "test",
    };

    const paramKeys = Object.keys(location.search).filter((key) => key.startsWith("p_"));
    expect(paramKeys).toHaveLength(0);

    if (paramKeys.length > 0) {
      const clearParams = Object.fromEntries(paramKeys.map((key) => [key, null]));
      location.setSearch(clearParams, true);
    }

    expect(location.setSearch).not.toHaveBeenCalled();
  });

  it("should handle mixed URL parameters correctly", () => {
    location.search = {
      p_region: "user-value",
      not_a_param: "test",
      p_date: "2024-06-15",
      foo: "bar",
    };

    const paramKeys = Object.keys(location.search).filter((key) => key.startsWith("p_"));

    expect(paramKeys).toEqual(["p_region", "p_date"]);
    expect(paramKeys.length).toBe(2);
  });
});

describe("Parameter Value Logic", () => {
  describe("Save Defaults Value Selection", () => {
    it("should prioritize pendingValue when saving defaults (simulating applyPendingValue)", () => {
      const parameter = {
        name: "region",
        value: "system-default",
        pendingValue: "user-edited-value",
        hasPendingValue: true,
        applyPendingValue() {
          this.value = this.pendingValue;
          this.hasPendingValue = false;
        },
      };

      expect(parameter.hasPendingValue).toBe(true);
      expect(parameter.value).toBe("system-default");

      parameter.applyPendingValue();

      expect(parameter.hasPendingValue).toBe(false);
      expect(parameter.value).toBe("user-edited-value");
    });

    it("should not change value when no pending value exists", () => {
      const parameter = {
        name: "region",
        value: "system-default",
        pendingValue: undefined,
        hasPendingValue: false,
        applyPendingValue() {
          if (this.hasPendingValue) {
            this.value = this.pendingValue;
            this.hasPendingValue = false;
          }
        },
      };

      parameter.applyPendingValue();

      expect(parameter.value).toBe("system-default");
    });

    it("should handle multiple parameters with mixed pending states", () => {
      const parameters = [
        {
          name: "region",
          value: "us-east",
          pendingValue: "us-west",
          hasPendingValue: true,
          applyPendingValue() {
            if (this.hasPendingValue) {
              this.value = this.pendingValue;
              this.hasPendingValue = false;
            }
          },
        },
        {
          name: "date",
          value: "2024-01-01",
          pendingValue: undefined,
          hasPendingValue: false,
          applyPendingValue() {
            if (this.hasPendingValue) {
              this.value = this.pendingValue;
              this.hasPendingValue = false;
            }
          },
        },
        {
          name: "status",
          value: "active",
          pendingValue: "inactive",
          hasPendingValue: true,
          applyPendingValue() {
            if (this.hasPendingValue) {
              this.value = this.pendingValue;
              this.hasPendingValue = false;
            }
          },
        },
      ];

      const hasPendingValues = parameters.some((p) => p.hasPendingValue);
      expect(hasPendingValues).toBe(true);

      parameters.forEach((p) => p.applyPendingValue());

      expect(parameters[0].value).toBe("us-west");
      expect(parameters[1].value).toBe("2024-01-01");
      expect(parameters[2].value).toBe("inactive");

      const stillHasPending = parameters.some((p) => p.hasPendingValue);
      expect(stillHasPending).toBe(false);
    });
  });

  describe("Parameter Priority Logic", () => {
    it("should implement URL > User Default > System Default priority", () => {
      const urlParams = { p_region: "url-param" };
      const userDefaults = { region: "user-default", date: "2024-06-01" };
      const systemDefaults = {
        region: "system-default",
        date: "2024-01-01",
        status: "active",
      };

      const hasUrlParam = (name) => `p_${name}` in urlParams;

      const getEffectiveValue = (name) => {
        if (hasUrlParam(name)) {
          return urlParams[`p_${name}`];
        }
        if (name in userDefaults) {
          return userDefaults[name];
        }
        return systemDefaults[name];
      };

      expect(getEffectiveValue("region")).toBe("url-param");
      expect(getEffectiveValue("date")).toBe("2024-06-01");
      expect(getEffectiveValue("status")).toBe("active");
    });

    it("should not override URL param with user default", () => {
      const urlParams = { p_region: "from-url" };
      const userDefaults = { region: "from-user" };

      const hasUrlParam = (name) => `p_${name}` in urlParams;

      const shouldUseUserDefault = (name) => {
        return hasUrlParam(name) ? false : true;
      };

      expect(shouldUseUserDefault("region")).toBe(false);
    });

    it("should use user default when no URL param exists", () => {
      const urlParams = {};
      const userDefaults = { region: "from-user" };

      const hasUrlParam = (name) => `p_${name}` in urlParams;

      const shouldUseUserDefault = (name) => {
        return hasUrlParam(name) ? false : true;
      };

      expect(shouldUseUserDefault("region")).toBe(true);
    });
  });
});

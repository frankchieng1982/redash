import { createParameter } from "..";
import Parameter from "../Parameter";

describe("Parameter Class Actual Behavior", () => {
  describe("pending value handling", () => {
    it("should initialize without pending value", () => {
      const param = createParameter({
        name: "test",
        title: "Test Param",
        type: "text",
        value: "initial-value",
      });

      expect(param.hasPendingValue).toBe(false);
      expect(param.value).toBe("initial-value");
    });

    it("should set pending value and mark as hasPendingValue", () => {
      const param = createParameter({
        name: "test",
        title: "Test Param",
        type: "text",
        value: "initial-value",
      });

      param.setPendingValue("new-value");

      expect(param.hasPendingValue).toBe(true);
      expect(param.pendingValue).toBe("new-value");
      expect(param.value).toBe("initial-value");
    });

    it("should applyPendingValue update value to pendingValue", () => {
      const param = createParameter({
        name: "test",
        title: "Test Param",
        type: "text",
        value: "initial-value",
      });

      param.setPendingValue("new-value");
      expect(param.hasPendingValue).toBe(true);

      param.applyPendingValue();

      expect(param.hasPendingValue).toBe(false);
      expect(param.value).toBe("new-value");
    });

    it("should clearPendingValue reset pending state", () => {
      const param = createParameter({
        name: "test",
        title: "Test Param",
        type: "text",
        value: "initial-value",
      });

      param.setPendingValue("new-value");
      expect(param.hasPendingValue).toBe(true);

      param.clearPendingValue();

      expect(param.hasPendingValue).toBe(false);
      expect(param.value).toBe("initial-value");
    });

    it("should hasPendingValue be false when pendingValue equals value", () => {
      const param = createParameter({
        name: "test",
        title: "Test Param",
        type: "text",
        value: "initial-value",
      });

      param.setPendingValue("initial-value");

      expect(param.hasPendingValue).toBe(false);
    });
  });

  describe("locals synchronization", () => {
    it("should updateLocals sync value to all local parameters", () => {
      const localParam1 = createParameter({
        name: "local1",
        title: "Local 1",
        type: "text",
        value: "old-value-1",
      });

      const localParam2 = createParameter({
        name: "local2",
        title: "Local 2",
        type: "text",
        value: "old-value-2",
      });

      const globalParam = createParameter({
        name: "global",
        title: "Global",
        type: "text",
        value: "original",
      });

      globalParam.locals = [localParam1, localParam2];

      globalParam.setValue("new-value");

      expect(localParam1.value).toBe("new-value");
      expect(localParam2.value).toBe("new-value");
    });

    it("should setValue automatically call updateLocals", () => {
      const localParam = createParameter({
        name: "local",
        title: "Local",
        type: "text",
        value: "old",
      });

      const globalParam = createParameter({
        name: "global",
        title: "Global",
        type: "text",
        value: "original",
      });

      globalParam.locals = [localParam];

      globalParam.setValue("updated");

      expect(localParam.value).toBe("updated");
    });

    it("should handle empty locals array", () => {
      const globalParam = createParameter({
        name: "global",
        title: "Global",
        type: "text",
        value: "original",
      });

      globalParam.locals = [];

      expect(() => {
        globalParam.setValue("new-value");
      }).not.toThrow();

      expect(globalParam.value).toBe("new-value");
    });

    it("should handle locals being undefined", () => {
      const globalParam = createParameter({
        name: "global",
        title: "Global",
        type: "text",
        value: "original",
      });

      expect(() => {
        globalParam.setValue("new-value");
      }).not.toThrow();

      expect(globalParam.value).toBe("new-value");
    });
  });

  describe("value normalization", () => {
    it("should normalize undefined to null", () => {
      const param = createParameter({
        name: "test",
        title: "Test",
        type: "text",
      });

      expect(param.value).toBeNull();
      expect(param.isEmpty).toBe(true);
    });

    it("should isEmpty be true when value is null", () => {
      const param = createParameter({
        name: "test",
        title: "Test",
        type: "text",
      });

      expect(param.isEmpty).toBe(true);
    });

    it("should isEmpty be false when value is set", () => {
      const param = createParameter({
        name: "test",
        title: "Test",
        type: "text",
        value: "some-value",
      });

      expect(param.isEmpty).toBe(false);
    });
  });

  describe("toUrlParams", () => {
    it("should generate URL params with p_ prefix", () => {
      const param = createParameter({
        name: "region",
        title: "Region",
        type: "text",
        value: "us-east",
      });

      const urlParams = param.toUrlParams();

      expect(urlParams).toEqual({ p_region: "us-east" });
    });

    it("should return null for empty values in URL params", () => {
      const param = createParameter({
        name: "region",
        title: "Region",
        type: "text",
      });

      const urlParams = param.toUrlParams();

      expect(urlParams).toEqual({ p_region: null });
    });
  });

  describe("fromUrlParams", () => {
    it("should set value from URL params", () => {
      const param = createParameter({
        name: "region",
        title: "Region",
        type: "text",
        value: "original",
      });

      param.fromUrlParams({ p_region: "from-url" });

      expect(param.value).toBe("from-url");
    });

    it("should not change value if URL param not present", () => {
      const param = createParameter({
        name: "region",
        title: "Region",
        type: "text",
        value: "original",
      });

      param.fromUrlParams({ p_other: "other-value" });

      expect(param.value).toBe("original");
    });
  });
});

describe("Parameter Static Methods", () => {
  describe("setValue", () => {
    it("should call setValue on parameter instance", () => {
      const param = createParameter({
        name: "test",
        title: "Test",
        type: "text",
        value: "initial",
      });

      Parameter.setValue(param, "new-value");

      expect(param.value).toBe("new-value");
    });

    it("should return null for non-object parameters", () => {
      expect(Parameter.setValue(null, "value")).toBeNull();
      expect(Parameter.setValue(undefined, "value")).toBeNull();
      expect(Parameter.setValue("string", "value")).toBeNull();
    });
  });

  describe("getExecutionValue", () => {
    it("should call getExecutionValue on parameter instance", () => {
      const param = createParameter({
        name: "test",
        title: "Test",
        type: "text",
        value: "test-value",
      });

      const result = Parameter.getExecutionValue(param);

      expect(result).toBe("test-value");
    });

    it("should return null for non-object parameters", () => {
      expect(Parameter.getExecutionValue(null)).toBeNull();
      expect(Parameter.getExecutionValue(undefined)).toBeNull();
      expect(Parameter.getExecutionValue("string")).toBeNull();
    });
  });
});

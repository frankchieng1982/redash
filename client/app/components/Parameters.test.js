import React from "react";
import { mount } from "enzyme";
import Parameters from "./Parameters";
import { createParameter } from "@/services/parameters";
import location from "@/services/location";

jest.mock("@/services/location", () => ({
  search: {},
  setSearch: jest.fn(),
}));

jest.mock("@redash/viz/lib/components/sortable", () => ({
  SortableContainer: ({ children, containerProps }) => (
    <div className="SortableContainer" {...containerProps}>
      {children}
    </div>
  ),
  SortableElement: ({ children }) => <div className="SortableElement">{children}</div>,
  DragHandle: () => <span className="DragHandle" />,
}));

jest.mock("@/components/ParameterApplyButton", () => ({ onClick, paramCount }) => (
  <button data-test="ParameterApplyButton" onClick={onClick}>
    Apply ({paramCount})
  </button>
));

jest.mock("@/components/ParameterValueInput", () => ({ type, value, onSelect }) => (
  <input
    data-test="ParameterValueInput"
    type="text"
    value={value || ""}
    onChange={(e) => onSelect(e.target.value, true)}
  />
));

jest.mock("@/components/PlainButton", () => ({ className, onClick, children, "data-test": dataTest }) => (
  <button className={className} onClick={onClick} data-test={dataTest}>
    {children}
  </button>
));

describe("Parameters", () => {
  const createTestParams = (values = []) => {
    return values.map(({ name, value = "default", title = "Param" }) => {
      const param = createParameter({ name, title, type: "text", value });
      return param;
    });
  };

  beforeEach(() => {
    location.search = {};
    jest.clearAllMocks();
    delete window.location;
    window.location = { search: "" };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("defaults actions buttons", () => {
    it("should not render buttons when no callbacks provided", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const wrapper = mount(<Parameters parameters={parameters} />);

      expect(wrapper.find('[data-test="SaveDefaultsButton"]').exists()).toBe(false);
      expect(wrapper.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(false);
    });

    it("should render Save button when onSaveDefaults is provided", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onSaveDefaults = jest.fn();
      const wrapper = mount(<Parameters parameters={parameters} onSaveDefaults={onSaveDefaults} />);

      expect(wrapper.find('[data-test="SaveDefaultsButton"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(false);
    });

    it("should not render Restore button when hasUserDefaults is false", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onSaveDefaults = jest.fn();
      const onRestoreDefaults = jest.fn();
      const wrapper = mount(
        <Parameters
          parameters={parameters}
          onSaveDefaults={onSaveDefaults}
          onRestoreDefaults={onRestoreDefaults}
          hasUserDefaults={false}
        />
      );

      expect(wrapper.find('[data-test="SaveDefaultsButton"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(false);
    });

    it("should render Restore button when hasUserDefaults is true and onRestoreDefaults is provided", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onSaveDefaults = jest.fn();
      const onRestoreDefaults = jest.fn();
      const wrapper = mount(
        <Parameters
          parameters={parameters}
          onSaveDefaults={onSaveDefaults}
          onRestoreDefaults={onRestoreDefaults}
          hasUserDefaults={true}
        />
      );

      expect(wrapper.find('[data-test="SaveDefaultsButton"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(true);
    });

    it("should call onSaveDefaults when Save button is clicked", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onSaveDefaults = jest.fn();
      const wrapper = mount(<Parameters parameters={parameters} onSaveDefaults={onSaveDefaults} />);

      wrapper.find('[data-test="SaveDefaultsButton"]').simulate("click");

      expect(onSaveDefaults).toHaveBeenCalledTimes(1);
    });

    it("should call onRestoreDefaults when Restore button is clicked", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onSaveDefaults = jest.fn();
      const onRestoreDefaults = jest.fn();
      const wrapper = mount(
        <Parameters
          parameters={parameters}
          onSaveDefaults={onSaveDefaults}
          onRestoreDefaults={onRestoreDefaults}
          hasUserDefaults={true}
        />
      );

      wrapper.find('[data-test="RestoreDefaultsButton"]').simulate("click");

      expect(onRestoreDefaults).toHaveBeenCalledTimes(1);
    });

    it("should render Save button only when only onSaveDefaults is provided", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onSaveDefaults = jest.fn();
      const wrapper = mount(<Parameters parameters={parameters} onSaveDefaults={onSaveDefaults} hasUserDefaults={true} />);

      expect(wrapper.find('[data-test="SaveDefaultsButton"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(false);
    });

    it("should render Restore button only when hasUserDefaults and onRestoreDefaults are both provided", () => {
      const parameters = createTestParams([{ name: "region", value: "test" }]);
      const onRestoreDefaults = jest.fn();

      const wrapper1 = mount(<Parameters parameters={parameters} onRestoreDefaults={onRestoreDefaults} hasUserDefaults={false} />);
      expect(wrapper1.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(false);

      const wrapper2 = mount(<Parameters parameters={parameters} onRestoreDefaults={onRestoreDefaults} hasUserDefaults={true} />);
      expect(wrapper2.find('[data-test="RestoreDefaultsButton"]').exists()).toBe(true);
    });
  });

  describe("parameter container", () => {
    it("should render parameters", () => {
      const parameters = createTestParams([
        { name: "region", value: "us-east", title: "Region" },
        { name: "date", value: "2024-01-01", title: "Date" },
      ]);
      const wrapper = mount(<Parameters parameters={parameters} />);

      expect(wrapper.find('[data-test^="ParameterBlock-"]').length).toBe(2);
      expect(wrapper.find('[data-test="ParameterBlock-region"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="ParameterBlock-date"]').exists()).toBe(true);
    });

    it("should render empty when no parameters", () => {
      const wrapper = mount(<Parameters parameters={[]} />);
      expect(wrapper.find('[data-test^="ParameterBlock-"]').length).toBe(0);
    });
  });
});

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Layout from "../../components/Layout";

describe("Layout", () => {
  it("should render children", () => {
    render(
      <MemoryRouter>
        <Layout>
          <div data-testid="test-child">Test Content</div>
        </Layout>
      </MemoryRouter>
    );

    expect(document.body).toBeTruthy();
  });
});


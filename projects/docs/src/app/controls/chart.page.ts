import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import {
  StarChart,
  StarChartAnimationOptions,
  StarChartAnnotation,
  StarChartAxesOptions,
  StarChartCenter,
  StarChartFormatOptions,
  StarChartOptions,
  StarChartPointRef,
  StarChartPointSelectEvent,
  StarChartPointSeries,
  StarChartResponsiveRule,
  StarChartSeries,
  StarChartTooltip,
} from '@star-ng/ui/chart';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './chart.page.scss',
  selector: 'docs-chart-page',
  imports: [DOCS, StarChart, StarChartCenter, StarChartTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Chart"
      lead="Bar, stacked bar, line, area, doughnut, pie, radar, polar area and scatter charts drawn as SVG, without a chart library. Every chart can show its data as a table. This is the equivalent of the PrimeNG p-chart."
      importFrom="import { StarChart } from '@star-ng/ui/chart';"
    >
      <docs-example
        heading="Bar chart"
        source="chart/bar"
        note="Series are grouped per category. A legend appears for two or more series; a click on a name hides or shows the series. Hover a column to see its values."
      >
        <star-chart
          type="bar"
          title="Orders per month"
          [labels]="months"
          [series]="orders"
          categoryLabel="Month"
        />
      </docs-example>

      <docs-example heading="Line chart" source="chart/line">
        <star-chart
          type="line"
          title="Orders per month, line"
          [labels]="months"
          [series]="orders"
        />
      </docs-example>

      <docs-example
        heading="Area chart"
        source="chart/area"
        note="An area chart is a line chart with a soft fill under each line."
      >
        <star-chart
          type="area"
          title="Orders per month, area"
          [labels]="months"
          [series]="orders"
        />
      </docs-example>

      <docs-example
        heading="Doughnut chart"
        source="chart/doughnut"
        note="One series as parts of a whole, with rounded slices, a small gap between them, and a legend row per slice with its value, share and a bar. Hover or focus a row to highlight its slice. With more than maxSlices categories (default 4) the largest stay and the rest become Other."
      >
        <star-chart
          type="doughnut"
          title="Traffic by channel"
          [labels]="channels"
          [series]="traffic"
        />
      </docs-example>

      <docs-example
        heading="Pie chart"
        source="chart/pie"
        note="A pie chart is a doughnut without the hole and the total."
      >
        <star-chart type="pie" title="Revenue by region" [labels]="regions" [series]="revenue" />
      </docs-example>

      <docs-example
        heading="Compact doughnut, the size of 0.12"
        source="chart/compact-round"
        [script]="compactScript"
        note="From 1.0 a doughnut or pie draws in a square up to --star-chart-round-size (16rem) with a legend row per slice beside it, so in a narrow card it is about twice as high as in 0.12. A smaller round size and a one-line legend on top give back the 0.12 size: here on one chart, or for the whole app with provideStarCharts (see the script) and the token in your styles."
      >
        <star-chart
          type="doughnut"
          title="Traffic by channel"
          [labels]="channels"
          [series]="traffic"
          [legend]="{ position: 'top', display: 'label' }"
          style="--star-chart-round-size: 8rem"
        />
      </docs-example>

      <docs-example
        heading="Your own colors, slices and center"
        source="chart/custom-doughnut"
        [script]="customScript"
        note="palette='status' and colorMap give each category its own color, kept when the data changes. arc shapes the slices; maxSlices null draws every category. The starChartCenter template fills the hole and gets the highlighted slice; highlighted is a two-way model that the legend, the slices and your code share."
      >
        <star-chart
          type="doughnut"
          title="Cases by status"
          [labels]="statuses"
          [series]="cases"
          palette="status"
          [colorMap]="statusColors"
          [arc]="{ innerRadius: '62%', cornerRadius: 6, padAngle: 1.5, hoverOffset: 8 }"
          [maxSlices]="null"
          [(highlighted)]="focusedStatus"
        >
          <ng-template starChartCenter let-total let-highlighted="highlighted">
            <span>{{ highlighted?.value ?? total }}</span>
            <small>{{ highlighted?.label ?? 'cases' }}</small>
          </ng-template>
        </star-chart>
        <p>Highlighted: {{ focusedStatus() === null ? 'none' : statuses[focusedStatus()!] }}</p>
      </docs-example>

      <docs-example
        heading="Options for the whole app"
        source="chart/options"
        [script]="optionsScript"
        note="Every option can be set once for the app with provideStarCharts, per chart type, in a named theme, in one options object, or in a single input; each layer merges over the one before. A minimalist chart needs only type, title, labels and series."
      >
        <star-chart
          type="bar"
          title="Orders per month, rounded"
          [labels]="months"
          [series]="orders"
          [options]="barOptions"
        />
        <star-chart
          type="line"
          title="Orders per month, smooth"
          [labels]="months"
          [series]="orders"
          [line]="{ curve: 'monotone', width: 3 }"
        />
      </docs-example>

      <docs-example
        heading="Axes, data labels and annotations"
        source="chart/axes"
        [script]="axesScript"
        note="axes sets each axis: ends, a log scale, reversed order, grid lines, a title, and dates on a time axis. dataLabels writes the values on the marks. annotations draws reference lines, bands and marked points; their labels are read with the description of the chart. format holds formatter functions for values, ticks, category names and shares."
      >
        <star-chart
          type="bar"
          title="Revenue per region against the target"
          [labels]="regions"
          [series]="revenue"
          [format]="thousands"
          [dataLabels]="true"
          [axes]="revenueAxes"
          [annotations]="target"
        />
        <star-chart
          type="line"
          title="Sign-ups per day, placed by date"
          [labels]="signupDays"
          [series]="signups"
          [axes]="timeAxes"
          [annotations]="launch"
        />
        <star-chart
          type="bar"
          title="Requests per endpoint, log scale"
          [horizontal]="true"
          [labels]="endpoints"
          [series]="requests"
          [axes]="logAxes"
        />
      </docs-example>

      <docs-example
        heading="Selection, responsive rules and animation"
        source="chart/motion"
        [script]="motionScript"
        note="selectionMode single or multiple lets a click, Enter or Space select points; the selected model holds them, and their marks are outlined. responsive merges options by the width of the chart: here the legend moves under the plot below 480px. animation sets the entry animation, or turns it off; reduced motion turns it off too."
      >
        <star-chart
          type="bar"
          title="Tickets per team, select to compare"
          [labels]="teams"
          [series]="tickets"
          selectionMode="multiple"
          [(selected)]="selectedPoints"
          [responsive]="narrowLegend"
          [animation]="slowMotion"
        />
        <p class="docs-output" role="status">Selected: {{ selectedText() }}</p>
      </docs-example>

      <docs-example
        heading="Long lines: decimation"
        source="chart/decimation"
        [script]="decimationScript"
        note="A line or area chart with more points than the threshold (default: twice the plot width in pixels) draws only the points that keep its shape: decimation sets the algorithm (lttb or min-max) and the threshold, or false draws every point. The focus targets and the hover bands follow the drawn points; the data table and exportCsv() keep all 600 values."
      >
        <star-chart
          type="line"
          title="Requests per minute, 600 samples"
          [labels]="samples"
          [series]="load"
          [decimation]="{ algorithm: 'min-max', threshold: 200 }"
          [line]="{ curve: 'linear', width: 1.5 }"
        />
      </docs-example>

      <docs-example
        heading="Stacked bar chart"
        source="chart/stacked-bar"
        note="Series are stacked in one column per category, the first series at the bottom. Hover a column to see each value and the total. Negative values stack below the baseline."
      >
        <star-chart
          type="stacked-bar"
          title="Orders per month by channel"
          [labels]="months"
          [series]="channelOrders"
          categoryLabel="Month"
        />
      </docs-example>

      <docs-example
        heading="Stacked bar chart, percent"
        source="chart/stacked-bar-percent"
        note="The percent input scales every column to 100 percent, to compare the shares of the channels. The tooltip and the table still show the real values."
      >
        <star-chart
          type="stacked-bar"
          title="Share of orders by channel"
          [labels]="months"
          [series]="channelOrders"
          categoryLabel="Month"
          percent
        />
      </docs-example>

      <docs-example
        heading="Radar chart"
        source="chart/radar"
        note="One polygon per series over one axis per category. All series share one scale, and the rings carry the values. Each series has its own marker shape as well as its color."
      >
        <star-chart
          type="radar"
          title="Product ratings by criterion"
          [labels]="criteria"
          [series]="ratings"
          categoryLabel="Criterion"
        />
      </docs-example>

      <docs-example
        heading="Polar area chart"
        source="chart/polar-area"
        note="One sector per category, all with the same angle. The area of a sector is in proportion to the value: the radius grows with the square root of the value, and the rings show round values on that scale."
      >
        <star-chart
          type="polar-area"
          title="Visits by weekday"
          [labels]="weekdays"
          [series]="weekdayVisits"
          categoryLabel="Weekday"
        />
      </docs-example>

      <docs-example
        heading="Scatter chart"
        source="chart/scatter"
        note="Points from x and y values on two numeric axes. Series data is a list of { x, y } points. Each series has its own marker shape as well as its color, and the table lists every point."
      >
        <star-chart
          type="scatter"
          title="Price against weight"
          [series]="products"
          categoryLabel="Weight (kg)"
          valueLabel="Price"
        />
      </docs-example>

      <docs-example
        heading="Long labels"
        source="chart/long-labels"
        note="A label that does not fit its column or axis is cut with an ellipsis. The full text shows as a title when you hover it, and stays in the data table."
      >
        <div class="docs-chart-narrow">
          <star-chart
            type="stacked-bar"
            title="Orders by region"
            [labels]="longRegions"
            [series]="regionChannels"
          />
        </div>
        <div class="docs-chart-narrow">
          <star-chart
            type="radar"
            title="Detailed ratings"
            [labels]="longCriteria"
            [series]="ratings"
          />
        </div>
      </docs-example>

      <docs-example
        heading="Data table"
        source="chart/table"
        note="The data table is always in the page for screen readers. The button switches the visible view. The table input starts with the table open."
      >
        <star-chart
          type="bar"
          title="Revenue by region, table"
          [labels]="regions"
          [series]="revenue"
          categoryLabel="Region"
          table
        />
      </docs-example>

      <docs-example
        heading="Keyboard, tooltip template and point selection"
        source="chart/interaction"
        [script]="interactionScript"
        note="Tab moves to the data points: one tab stop for the chart. Arrow Right and Arrow Left move along a series, Arrow Down and Arrow Up to the next or the previous series, Home and End to the ends. The tooltip shows on hover and on focus. ng-template starChartTooltip replaces its content (context: the points, and label). A click, or Enter or Space on a focused point, emits pointSelect."
      >
        <div class="docs-stack">
          <star-chart
            type="line"
            title="Orders per month, interactive"
            [labels]="months"
            [series]="orders"
            (pointSelect)="picked.set($event)"
          >
            <ng-template starChartTooltip let-points let-label="label">
              <span class="star-chart__tip-title">{{ label }}</span>
              @for (point of points; track point.seriesIndex) {
                <span class="star-chart__tip-row"
                  >{{ point.series }}: {{ point.value }} orders</span
                >
              }
            </ng-template>
          </star-chart>
          <p class="docs-output" role="status">
            Selected:
            {{
              picked()
                ? orders[picked()!.seriesIndex].label +
                  ', ' +
                  months[picked()!.index] +
                  ': ' +
                  picked()!.value
                : 'none'
            }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Value format and axis range"
        source="chart/value-format"
        note="valueFormat takes Intl.NumberFormat options for the axis, the tooltip, the table and the names of the points. min, max and stepSize fix the value axis; values beyond an end stop at that end."
      >
        <star-chart
          type="bar"
          title="Revenue per region"
          locale="en-US"
          [labels]="regions"
          [series]="revenue"
          [valueFormat]="euro"
          [min]="0"
          [max]="60000"
          [stepSize]="15000"
        />
      </docs-example>

      <docs-example
        heading="Horizontal bars"
        source="chart/horizontal"
        note="horizontal turns a bar or stacked bar chart on its side: the bars run along the line and the category names go down the side, with room for long names."
      >
        <star-chart
          type="bar"
          horizontal
          title="Orders per region"
          [labels]="longRegions"
          [series]="regionChannels"
        />
      </docs-example>

      <docs-example
        heading="Combo chart with a second axis"
        source="chart/combo"
        [script]="comboScript"
        note="In a bar, line or area chart, a series can set type ('bar' or 'line') and axis ('primary' or 'secondary'). Here the order count is bars on the left axis and the return rate is a line on a second axis at the end of the plot. The second axis is titled with the names of its series, and the legend marks them (right axis)."
      >
        <star-chart type="bar" title="Orders and return rate" [labels]="months" [series]="combo" />
      </docs-example>

      <docs-example
        heading="Export as SVG or PNG"
        source="chart/export"
        [script]="exportScript"
        note="exportSvg() returns the plot as a stand-alone SVG document: the colors of the tokens are resolved and the title is in it. exportPng(scale) draws it on a canvas and resolves to a PNG Blob. Both work in the browser only: on the server exportSvg() returns an empty string and exportPng() resolves to null. exportCsv() returns the rows of the data table as CSV text (numbers, or the shown values with formatted: true), on the server too."
      >
        <div class="docs-stack">
          <star-chart
            #exported
            type="bar"
            title="Orders per month, export"
            [labels]="months"
            [series]="orders"
          />
          <div class="docs-row">
            <button
              type="button"
              class="star-btn star-btn--secondary"
              (click)="downloadSvg(exported)"
            >
              Download SVG
            </button>
            <button
              type="button"
              class="star-btn star-btn--secondary"
              (click)="downloadPng(exported)"
            >
              Download PNG
            </button>
            <button
              type="button"
              class="star-btn star-btn--secondary"
              (click)="downloadCsv(exported)"
            >
              Download CSV
            </button>
          </div>
        </div>
      </docs-example>

      <docs-example
        heading="Legend: hide series and placement"
        source="chart/legend"
        [script]="legendScript"
        note="Each name in the legend is a toggle button (aria-pressed): a click hides or shows its series, and the hiddenSeries model holds the positions of the hidden series. Colors and markers stay with their series. The data table keeps every series. legendPosition places the legend at the top (default), the bottom, the start or the end."
      >
        <div class="docs-stack">
          <star-chart
            type="line"
            title="Orders by channel"
            [labels]="months"
            [series]="channelOrders"
            [(hiddenSeries)]="hiddenChannels"
            legendPosition="end"
          />
          <p class="docs-output" role="status">
            Hidden series: {{ hiddenChannels().join(', ') || 'none' }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Legend selection"
        source="chart/legend-select"
        [script]="legendSelectScript"
        note="A click, Enter or Space on a legend item emits legendSelect, with the same event as pointSelect. Doughnut and pie: the slice. By default the row also selects its slice and emits pointSelect, as a click on the slice does; legendSelectsPoint false keeps pointSelect for the slices. In a chart with series the item still hides or shows its series, and the event carries the series (seriesIndex, index -1)."
      >
        <div class="docs-stack">
          <star-chart
            type="doughnut"
            title="Revenue by region, legend selection"
            [labels]="regions"
            [series]="revenue"
            [legendSelectsPoint]="false"
            (legendSelect)="legendPicked.set($event)"
          />
          <p class="docs-output" role="status">
            From the legend:
            {{
              legendPicked()
                ? regions[legendPicked()!.index] + ': ' + legendPicked()!.value
                : 'none'
            }}
          </p>
        </div>
      </docs-example>

      <docs-example
        heading="Sizing"
        source="chart/sizing"
        note="The chart fills the width of its container and keeps its aspect ratio (the view box does not change). Set the width on a wrapper. In a narrow container the axis text grows back to stay readable, and the category labels thin out: here every second month has a label. The focus targets, the tooltip and the table keep every month."
      >
        <div class="docs-chart-narrow">
          <star-chart type="bar" title="Orders, narrow" [labels]="months" [series]="single" />
        </div>
        <div class="docs-chart-narrow">
          <star-chart
            type="line"
            title="Visits per month, narrow"
            [labels]="yearMonths"
            [series]="yearVisits"
          />
        </div>
      </docs-example>

      <h2>Choosing a chart</h2>
      <ul>
        <li>
          <strong>Bar</strong>: compare values of a few categories, one bar per series.
          <strong>Stacked bar</strong>: show how a total divides into parts. Use the percent input
          when the shares matter more than the totals. Segments that do not start at the baseline
          are hard to compare between columns, so use a grouped bar when exact comparison of every
          series is the goal.
        </li>
        <li>
          <strong>Line</strong> and <strong>area</strong>: change over ordered categories such as
          months. Use an area chart for one series, or for a few series that do not hide each other.
        </li>
        <li>
          <strong>Doughnut</strong> and <strong>pie</strong>: parts of a whole with a few categories
          (the three largest are shown, the rest is grouped as Other).
        </li>
        <li>
          <strong>Radar</strong>: compare the profile of two or three items over the same 5 to 12
          criteria on one scale. It does not suit criteria with different units, or many series.
        </li>
        <li>
          <strong>Polar area</strong>: one value per category when the categories repeat in a cycle,
          such as weekdays or hours. For a plain comparison a bar chart reads better.
        </li>
        <li>
          <strong>Scatter</strong>: the relation of two measured values, one point per item. Use it
          when the x values are measurements and not a fixed list of categories.
        </li>
      </ul>

      <h2>Stacked bar, radar, polar area and scatter</h2>
      <ul>
        <li>
          <strong>Negative values.</strong> A stacked bar stacks negative values below the baseline
          and positive values above it. A radar chart puts the lowest end of its scale in the
          center. A polar area chart cannot draw a negative area, so it reads a negative value as 0.
        </li>
        <li>
          <strong>Missing values.</strong> A value that is <code>null</code>, <code>NaN</code> or
          not finite counts as 0 in stacked bar, radar and polar area charts. A scatter point with a
          missing x or y is not drawn and is not in the table.
        </li>
        <li>
          <strong>Polar area scale.</strong> The area of a sector, not its radius, carries the
          value, because the eye reads area. A value four times as large has a sector with four
          times the area and twice the radius.
        </li>
        <li>
          <strong>Colors and marks.</strong> Marks have an outline in a darker tone of the series
          color, so they keep 3:1 contrast with the background in both themes. Radar and scatter
          also give each series its own marker shape. A polar area chart uses one color because the
          categories are named at the chart, not in a legend.
        </li>
        <li>
          <strong>Long labels.</strong> Labels are cut to fit their column or axis, with an
          ellipsis. The full text shows as a title and stays in the table.
        </li>
      </ul>

      <h2>Series colors and themes</h2>
      <p>
        By default series use the tokens <code>--star-chart-1</code> to
        <code>--star-chart-8</code> in a fixed order. They have separate values for the light and
        the dark theme, so a chart follows the theme without a change in the template. Override a
        token to change a series color everywhere. A chart shows at most eight series; in
        development mode it warns when it gets more.
      </p>
      <p>
        To choose colors per chart, set <code>palette</code> (<code>'categorical'</code>,
        <code>'status'</code>, a palette of <code>provideStarCharts</code>, or a list of colors),
        <code>colorMap</code> (a color per category or series name, kept when the data changes), or
        <code>color</code> and <code>colors</code> on a series. A series <code>color</code> can be a
        function of the point, for example to color negative bars. The order of strength is: point,
        <code>colorMap</code>, series, palette.
      </p>
      <h2>Options, from minimal to full control</h2>
      <p>
        A chart needs only <code>type</code>, <code>title</code>, <code>labels</code> and
        <code>series</code>. Everything else is optional and merges in layers: the library defaults,
        <code>provideStarCharts({{ '{' }} defaults {{ '}' }})</code>, its <code>types</code> entry
        for the chart type, the named <code>theme</code>, the <code>options</code> input, then the
        single inputs <code>palette</code>, <code>colorMap</code>, <code>arc</code>,
        <code>bar</code>, <code>line</code>, <code>legend</code>, <code>maxSlices</code>,
        <code>format</code>, <code>axes</code>, <code>dataLabels</code> and
        <code>annotations</code>. Objects merge key by key; a later layer wins. Functions and arrays
        replace.
      </p>
      <h2>Axes, formatters, data labels and annotations</h2>
      <p>
        <code>axes</code> has a <code>value</code>, a <code>secondary</code> and a
        <code>category</code> axis. A value axis takes <code>min</code>, <code>max</code>,
        <code>stepSize</code>, <code>scale: 'log'</code>, <code>reverse</code>, <code>grid</code>,
        <code>show</code>, <code>title</code> and a tick <code>format</code>. The category axis
        takes <code>reverse</code> (<code>'rtl'</code> reverses it only in a right-to-left page),
        <code>grid</code>, <code>show</code>, <code>title</code>, <code>format</code>, and
        <code>type: 'time'</code>: the labels are ISO dates, shown with <code>dateFormat</code>, and
        line and area charts place the points by date. The <code>min</code>, <code>max</code> and
        <code>stepSize</code> inputs still set the value axis.
      </p>
      <p>
        <code>format</code> takes functions: <code>value</code> (tooltip, table, legend, data labels
        and the names read by screen readers), <code>tick</code>, <code>category</code> and
        <code>percent</code>. Without them, <code>valueFormat</code> and <code>locale</code> apply.
        Data labels are drawn under a halo of the surface color, so they stay readable on any mark;
        slices smaller than <code>minAngle</code> and segments smaller than <code>minSize</code> get
        none. Annotations are drawn in the plot and their labels are added to the accessible
        description; values in the table are not changed by them.
      </p>
      <p>
        Some colors have less than 3:1 contrast with the background. Meaning is therefore never
        carried by color alone: the legend names each series and every chart offers the data table.
      </p>

      <h2>Selection, responsive rules and animation</h2>
      <p>
        With <code>selectionMode</code> (or <code>selection.mode</code>) set to
        <code>'single'</code> or <code>'multiple'</code>, a click or Enter or Space on a data point
        selects it or clears it. <code>selected</code> is a model of
        <code>{{ '{' }} seriesIndex, index {{ '}' }}</code> references: bind it two-way, or set it
        to select points from outside. Selected bars, segments, slices and points are outlined in
        <code>--star-chart-selected</code>, the focus target keeps a ring, and its name ends in
        "selected". <code>pointSelect</code> still fires for every point.
      </p>
      <p>
        <code>responsive</code> is a list of rules with <code>maxWidth</code> and
        <code>minWidth</code> in CSS pixels and the <code>options</code> to use: every rule that
        holds for the width of the chart element is merged over the other options, in order. Rules
        can be set in <code>provideStarCharts</code>, in <code>options</code> or with the input.
      </p>
      <p>
        The marks come in once, when they are added: bars grow from their base, lines and areas are
        drawn from the start of the category axis, and slices, sectors and points fade in.
        <code>animation</code> takes <code>false</code>, or <code>duration</code>,
        <code>easing</code> and <code>stagger</code> (delay per category, at most 600ms in all). The
        animation never runs when the user prefers reduced motion.
      </p>

      <h2>Right-to-left</h2>
      <p>
        The plot keeps its left-to-right geometry in a right-to-left page, as numeric axes do. The
        title, the legend and the data table follow the page direction and start on the right. See
        the Right-to-left guide. To make a category axis, such as time, run from right to left too,
        set <code>axes: {{ '{' }} category: {{ '{' }} reverse: 'rtl' {{ '}' }} {{ '}' }}</code
        >: it is reversed only in a right-to-left page, and the arrow keys follow it.
      </p>

      <docs-api
        [of]="['StarChart', 'StarChartTooltip', 'StarChartCenter', 'StarChartLegendItem']"
        [slots]="slots"
        [cssVars]="cssVars"
        [keyboard]="keyboard"
      />
    </docs-page>
  `,
})
export class ChartPage {
  protected readonly euro: Intl.NumberFormatOptions = {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  };
  protected readonly combo: StarChartSeries[] = [
    { label: 'Orders', data: [120, 150, 170, 140, 190, 210] },
    {
      label: 'Return rate (%)',
      data: [4.2, 3.8, 5.1, 4.6, 3.2, 2.9],
      type: 'line',
      axis: 'secondary',
    },
  ];
  protected readonly comboScript = `readonly combo: StarChartSeries[] = [
  { label: 'Orders', data: [120, 150, 170, 140, 190, 210] },
  { label: 'Return rate (%)', data: [4.2, 3.8, 5.1, 4.6, 3.2, 2.9], type: 'line', axis: 'secondary' },
];`;
  protected downloadSvg(chart: StarChart): void {
    const svg = chart.exportSvg();
    if (svg) this.download(new Blob([svg], { type: 'image/svg+xml' }), 'orders.svg');
  }
  protected async downloadPng(chart: StarChart): Promise<void> {
    const png = await chart.exportPng(2);
    if (png) this.download(png, 'orders.png');
  }
  protected downloadCsv(chart: StarChart): void {
    this.download(new Blob([chart.exportCsv()], { type: 'text/csv' }), 'orders.csv');
  }
  private download(blob: Blob, name: string): void {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }
  protected readonly exportScript = `downloadPng(chart: StarChart): void {
  chart.exportPng(2).then((png) => {
    if (!png) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    link.download = 'orders.png';
    link.click();
    URL.revokeObjectURL(link.href);
  });
}`;
  protected readonly hiddenChannels = signal<readonly number[]>([2]);
  protected readonly legendScript = `readonly hiddenChannels = signal<readonly number[]>([2]);`;
  protected readonly picked = signal<StarChartPointSelectEvent | null>(null);
  protected readonly legendPicked = signal<StarChartPointSelectEvent | null>(null);
  protected readonly legendSelectScript = `readonly legendPicked = signal<StarChartPointSelectEvent | null>(null);`;
  protected readonly interactionScript = `readonly picked = signal<StarChartPointSelectEvent | null>(null);`;
  protected readonly statuses = ['Open', 'In progress', 'On hold', 'Resolved', 'Closed'];
  protected readonly cases: StarChartSeries[] = [{ label: 'Cases', data: [20, 9, 15, 7, 10] }];
  protected readonly statusColors = {
    Open: 'info',
    'In progress': 'accent',
    'On hold': 'warning',
    Resolved: 'success',
    Closed: 'neutral',
  };
  protected readonly focusedStatus = signal<number | null>(null);
  protected readonly customScript = `readonly statuses = ['Open', 'In progress', 'On hold', 'Resolved', 'Closed'];
readonly cases: StarChartSeries[] = [{ label: 'Cases', data: [20, 9, 15, 7, 10] }];
// Status keys map to the --star-chart-status-* tokens; any CSS color works too.
readonly statusColors = {
  Open: 'info',
  'In progress': 'accent',
  'On hold': 'warning',
  Resolved: 'success',
  Closed: 'neutral',
};
readonly focusedStatus = signal<number | null>(null);`;
  protected readonly barOptions: StarChartOptions = {
    bar: { cornerRadius: 8, maxWidth: 20 },
    legend: { position: 'bottom' },
  };
  protected readonly compactScript = `// The whole app keeps the 0.12 size of doughnut and pie charts.
// app.config.ts
providers: [
  provideStarCharts({
    types: {
      doughnut: { legend: { position: 'top', display: 'label' } },
      pie: { legend: { position: 'top', display: 'label' } },
    },
  }),
],

// styles.css
.star-chart {
  --star-chart-round-size: 8rem;
}`;
  protected readonly optionsScript = `// app.config.ts: every chart of the app
providers: [
  provideStarCharts({
    defaults: { bar: { cornerRadius: 6 } },
    types: { doughnut: { arc: { cornerRadius: 6 } } },
    themes: { compact: { legend: { display: 'label' } } },
    palettes: { brand: ['#0f6cbd', '#c2410c', '#15803d'] },
  }),
],

// One chart: an options object, or single inputs over it.
readonly barOptions: StarChartOptions = {
  bar: { cornerRadius: 8, maxWidth: 20 },
  legend: { position: 'bottom' },
};`;
  protected readonly thousands: StarChartFormatOptions = {
    value: (value) => `€${Math.round(value / 1000)}k`,
  };
  protected readonly revenueAxes: StarChartAxesOptions = {
    value: { title: 'Revenue' },
    category: { title: 'Region' },
  };
  protected readonly target: StarChartAnnotation[] = [
    { type: 'line', value: 30000, label: 'Target €30k', color: 'danger' },
  ];
  protected readonly signupDays = [
    '2026-03-02',
    '2026-03-03',
    '2026-03-04',
    '2026-03-09',
    '2026-03-10',
    '2026-03-16',
  ];
  protected readonly signups: StarChartSeries[] = [
    { label: 'Sign-ups', data: [120, 135, 128, 190, 210, 260] },
  ];
  protected readonly timeAxes: StarChartAxesOptions = {
    category: { type: 'time', grid: true, dateFormat: { day: 'numeric', month: 'short' } },
    value: { min: 0 },
  };
  protected readonly launch: StarChartAnnotation[] = [
    { type: 'band', axis: 'category', from: 3, to: 5, label: 'Launch week' },
    { type: 'point', index: '2026-03-16', value: 260, label: 'Record' },
  ];
  protected readonly endpoints = ['/search', '/login', '/orders', '/export'];
  protected readonly requests: StarChartSeries[] = [
    { label: 'Requests', data: [182000, 9400, 1250, 38] },
  ];
  protected readonly logAxes: StarChartAxesOptions = { value: { scale: 'log' } };
  protected readonly motionScript = `readonly selectedPoints = signal<readonly StarChartPointRef[]>([]);
readonly narrowLegend: StarChartResponsiveRule[] = [
  { maxWidth: 480, options: { legend: { position: 'bottom' } } },
];
readonly slowMotion: StarChartAnimationOptions = { duration: 700, stagger: 60 };`;
  protected readonly axesScript = `readonly thousands: StarChartFormatOptions = {
  value: (value) => \`€\${Math.round(value / 1000)}k\`,
};
readonly revenueAxes: StarChartAxesOptions = {
  value: { title: 'Revenue' },
  category: { title: 'Region' },
};
readonly target: StarChartAnnotation[] = [
  { type: 'line', value: 30000, label: 'Target €30k', color: 'danger' },
];

// Time axis: ISO dates as labels, placed by date.
readonly timeAxes: StarChartAxesOptions = {
  category: { type: 'time', grid: true, dateFormat: { day: 'numeric', month: 'short' } },
  value: { min: 0 },
};
readonly launch: StarChartAnnotation[] = [
  { type: 'band', axis: 'category', from: 3, to: 5, label: 'Launch week' },
  { type: 'point', index: '2026-03-16', value: 260, label: 'Record' },
];

readonly logAxes: StarChartAxesOptions = { value: { scale: 'log' } };`;
  protected readonly slots: readonly DocsRow[] = [
    {
      name: 'plugins input',
      description:
        'Not a slot: StarChartPlugin objects with beforeDraw (a layer under the plot) and afterDraw (a layer over it). The layers are aria-hidden. The context has the svg, the layer, the type, labels, series and merged options, and for bar, line and area charts the plot area and the category(index) and value(value, axis) positions. refresh() draws again. PrimeNG plugins and refresh().',
    },
    {
      name: 'ng-template starChartTooltip',
      description:
        'Content of the tooltip. Context: $implicit and points (seriesIndex, index, value, series, label of each point at the hover position), label (the category, or the series for scatter).',
    },
    {
      name: 'ng-template starChartCenter',
      description:
        'Doughnut only: content of the hole, in place of the total. Context: $implicit and total, highlighted (the highlighted slice: index, label, value, percent, color; or null).',
    },
    {
      name: 'ng-template starChartLegendItem',
      description:
        'Content of a legend item. The chart keeps the button, its name, toggle and highlight. Context: $implicit and item (index, label, color, value, percent, hidden, active).',
    },
  ];
  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  protected readonly yearMonths = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  protected readonly yearVisits: StarChartSeries[] = [
    { label: 'Visits', data: [820, 940, 910, 880, 1020, 960, 870, 900, 1100, 1180, 1250, 1320] },
  ];
  protected readonly orders: StarChartSeries[] = [
    { label: 'Received', data: [120, 150, 170, 140, 190, 210] },
    { label: 'Shipped', data: [110, 140, 160, 135, 180, 200] },
  ];
  protected readonly single: StarChartSeries[] = [
    { label: 'Received', data: [120, 150, 170, 140, 190, 210] },
  ];
  protected readonly channelOrders: StarChartSeries[] = [
    { label: 'Web', data: [120, 150, 170, 140, 190, 210] },
    { label: 'Mobile app', data: [80, 95, 120, 130, 150, 185] },
    { label: 'Phone', data: [40, 38, 35, 30, 28, 25] },
    { label: 'Partner', data: [25, 30, 28, 45, 52, 60] },
  ];
  protected readonly criteria = [
    'Battery',
    'Display',
    'Sound',
    'Build',
    'Value for money',
    'Support',
  ];
  protected readonly ratings: StarChartSeries[] = [
    { label: 'Model A', data: [8, 6, 7, 9, 5, 7] },
    { label: 'Model B', data: [6, 9, 8, 7, 6, 5] },
    { label: 'Model C', data: [7, 7, 5, 6, 9, 8] },
  ];
  protected readonly longRegions = [
    'Northern coastal region',
    'Southern inland region',
    'Eastern highlands',
  ];
  protected readonly regionChannels: StarChartSeries[] = [
    { label: 'Web', data: [120, 90, 60] },
    { label: 'Phone', data: [30, 45, 20] },
  ];
  protected readonly longCriteria = [
    'Battery life under heavy load',
    'Display brightness outdoors',
    'Sound',
    'Build quality and materials',
    'Value for money',
    'Customer support response',
  ];
  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly weekdayVisits: StarChartSeries[] = [
    { label: 'Visits', data: [820, 940, 910, 880, 1020, 460, 310] },
  ];
  protected readonly products: StarChartPointSeries[] = [
    {
      label: 'Backpacks',
      data: [
        { x: 0.6, y: 35 },
        { x: 0.9, y: 52 },
        { x: 1.1, y: 48 },
        { x: 1.4, y: 79 },
        { x: 1.8, y: 95 },
        { x: 2.1, y: 88 },
      ],
    },
    {
      label: 'Suitcases',
      data: [
        { x: 2.4, y: 110 },
        { x: 3.1, y: 135 },
        { x: 3.6, y: 180 },
        { x: 4.2, y: 165 },
        { x: 4.9, y: 240 },
        { x: 5.5, y: 215 },
      ],
    },
  ];
  protected readonly regions = ['North', 'South', 'East', 'West'];
  protected readonly samples = Array.from({ length: 600 }, (_, i) => {
    const minutes = 9 * 60 + i;
    return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  });
  protected readonly load: StarChartSeries[] = [
    {
      label: 'Requests',
      // A daily wave with noise and two short spikes; fixed, so the page looks the same each time.
      data: this.samples.map((_, i) => {
        const noise = Math.sin(i * 12.9898) * 43758.5453;
        const spike = i === 190 ? 900 : i === 470 ? 700 : 0;
        return Math.round(400 + 220 * Math.sin(i / 60) + 60 * (noise - Math.floor(noise)) + spike);
      }),
    },
  ];
  protected readonly decimationScript = `// 600 points drawn as at most 200: min-max keeps every peak and dip.
<star-chart
  type="line"
  [labels]="samples"
  [series]="load"
  [decimation]="{ algorithm: 'min-max', threshold: 200 }"
/>`;
  protected readonly teams = ['Billing', 'Support', 'Platform', 'Mobile', 'Data'];
  protected readonly tickets: StarChartSeries[] = [
    { label: 'Opened', data: [42, 65, 28, 37, 19] },
    { label: 'Closed', data: [38, 58, 31, 30, 22] },
  ];
  protected readonly selectedPoints = signal<readonly StarChartPointRef[]>([]);
  protected readonly selectedText = computed(() => {
    const picked = this.selectedPoints();
    if (!picked.length) return 'none';
    return picked
      .map((p) => `${this.tickets[p.seriesIndex]?.label} ${this.teams[p.index]}`)
      .join(', ');
  });
  protected readonly narrowLegend: StarChartResponsiveRule[] = [
    { maxWidth: 480, options: { legend: { position: 'bottom' } } },
  ];
  protected readonly slowMotion: StarChartAnimationOptions = { duration: 700, stagger: 60 };
  protected readonly revenue: StarChartSeries[] = [
    { label: 'Revenue', data: [48000, 32000, 27000, 41000] },
  ];
  protected readonly channels = ['Search', 'Direct', 'Referral', 'Email', 'Social'];
  protected readonly traffic: StarChartSeries[] = [
    { label: 'Visits', data: [5200, 3100, 1400, 900, 600] },
  ];

  protected readonly cssVars: readonly DocsRow[] = [
    { name: '--star-chart-1 … --star-chart-8', description: 'Series colors, in fixed order.' },
    {
      name: '--star-chart-status-info, -success, -warning, -danger, -neutral, -accent',
      description:
        'The status palette (palette="status", and status keys in colorMap or a series color). Each is at least 4.7:1 on the surface in both themes.',
    },
    {
      name: '--star-chart-annotation',
      description:
        'Color of the annotations without their own color: lines, bands, points and labels. Default: the neutral status color.',
    },
    {
      name: '--star-chart-annotation-band-opacity',
      description: 'Opacity of an annotation band. Default 0.12.',
    },
    {
      name: '--star-chart-selected',
      description:
        'Outline of a selected mark and ring of a selected point. Default --star-text-strong.',
    },
    {
      name: '--star-chart-round-size',
      description:
        'Largest width of a doughnut or pie chart. It shrinks to fit a narrow chart. Default 16rem.',
    },
    {
      name: '--star-chart-legend-bar-height',
      description: 'Height of the share bar in a detail legend row. Default 4px.',
    },
    { name: '--star-border', description: 'Color of the grid lines.' },
    {
      name: '--star-border-strong',
      description: 'Color of the hover crosshair of line charts and the zero line of stacked bars.',
    },
    { name: '--star-text-muted', description: 'Color of axis labels and the legend.' },
    {
      name: '--star-surface',
      description:
        'Gap between marks, ring around line dots, and halo behind the ring labels of radar and polar area charts.',
    },
    {
      name: '--star-text-strong',
      description:
        'Mixed into the series color to make the outline of stacked bar, radar, polar area and scatter marks.',
    },
    { name: '--star-tooltip-surface', description: 'Background of the hover tooltip.' },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    {
      name: 'Tab, then Enter or Space',
      description:
        'Focuses the Table / Chart button and switches the view. The chart has an accessible name (the title) and a description: the kind of chart, the number of series and items, and the range of values.',
    },
    {
      name: 'Tab to the data points',
      description:
        'One tab stop for all points. Each point reads its series, category and value, and shows the tooltip.',
    },
    {
      name: 'Arrow Right / Arrow Left, Home / End',
      description: 'Moves along the series. The plot keeps left to right in right-to-left pages.',
    },
    { name: 'Arrow Down / Arrow Up', description: 'Moves to the next or the previous series.' },
    {
      name: 'Horizontal bars',
      description:
        'The categories run down the side, so Arrow Down and Arrow Up move along a series, and Arrow Right and Arrow Left move between the series.',
    },
    { name: 'Enter / Space', description: 'Selects the focused point (pointSelect).' },
    {
      name: 'Enter / Space on a legend item',
      description:
        'Emits legendSelect. Doughnut and pie: also selects the slice (pointSelect) unless legendSelectsPoint is false. Series: hides or shows the series.',
    },
  ];
}

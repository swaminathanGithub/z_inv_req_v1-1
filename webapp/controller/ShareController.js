sap.ui.define([
	"sap/ui/base/Object",
	//"jtc/po/req/model/oDataPowo",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageToast",
	"sg/gov/jtc/JTC-InvoiceApp/utils/Validator",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/Token",
	"sap/m/UploadCollectionParameter"
], function(
	Object,
	//ODataPowo,
	JSONModel,
	MessageToast,
	Validator,
	Filter,
	FilterOperator,
	Token,
	UploadCollectionParameter
) {
	"use strict";
	
	return Object.extend("jtc.req.po.controller.ShareController", {
		constructor: function(oView) {
			this._oView = oView;
			this._oController = this._oView.getController();
			//this._oDataCall = new ODataPowo();
			this._oComboBox = [];
			this._oSearchHelp = null;
			this._sValueHelp = [];
			this._oValidator = new Validator();
			this._inputDomId = "";
			this._sPurchGrp = "";
			this._searchHelpStatus = "NotStart";
			
			/*this._jsHelp = 
				new JSONModel(jQuery.sap.getModulePath("jtc.po.req/model", "/helpConf.json"));*/
			//this._jsHelp = this._oController.getOwnerComponent().getModel("helpConf");
			//this._jsHelpInit = this._oController.getOwnerComponent().getModel("helpInit");
			//this._jsHelp.attachRequestCompleted(this._jsHelp, this);
			//this._jsHelpDefault = new JSONModel(jQuery.sap.getModulePath("jtc.po.req/model", "/helpConf.json"));
		},
		validateFields: function() {
			
			var isValid = true,
				that = this,
				msg = {message: "", severity: "", additionalText: "", type: ""};

			// Validate input fields against root page with id 'somePage'
			var oControls = this._oView.getControlsByFieldGroupId("required")
						.concat(this._oView.getControlsByFieldGroupId("required-nonbinding"))
						.concat(this._oView.getControlsByFieldGroupId("required-showKey"))
						.concat(this._oView.getControlsByFieldGroupId("required-fillValueDescFirst"))
						.concat(this._oView.getControlsByFieldGroupId("validate")),
				errMsgs = [];
			
		//	oControls.push(this._oView.byId("txtPoDesc"));
			jQuery.each(oControls, function(i, control) {
				that._oValidator.validate(control);
				if (isValid && !that._oValidator._isValid) {
					isValid = that._oValidator._isValid;
				}
				if (that._oValidator._errMsg) {
					msg = that._oValidator._errMsg;
					msg.severity = msg.type;
					errMsgs.push(msg);
					control.setValueStateText(msg.message);
					control.setValueState("Error");
				}
			});
			if (errMsgs.length > 0) {
				if (this._oView.getModel("oMessage")) {
					this._oView.getModel("oMessage").setProperty("/", errMsgs);
				} else {
					this._oView.setModel(new JSONModel(errMsgs), "oMessage");
				}
			}
			return isValid;
		},
	});
});